import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost, getStoredUser, getStoredSchoolId, getStoredSchoolType } from '../utils/api';
import { paginated, normalizeStudent, normalizeInboxItem } from '../utils/normalize';
import { tr } from '../i18n/tr';

const ParentContext = createContext(null);

const emptyState = {
  school: { id: null, name: '', type: 'school' },
  profile: { first_name: '', last_name: '', phone: '', email: '', address: '' },
  children: [],
  // Données dashboard consolidées depuis /api/academics/students/parent-dashboard/
  dashboardData: null,
  announcements: [],
  eventNotifications: [],
  selectedChildId: null,
  globalSearch: '',
  loading: true,
  error: null,
};

export function ParentProvider({ children }) {
  const [state, setState] = useState(() => {
    const user = getStoredUser();
    const nameParts = (user?.full_name || '').split(' ');
    return {
      ...emptyState,
      school: {
        ...emptyState.school,
        type: getStoredSchoolType() || 'school',
        logo: user?.school_logo || '',
      },
      profile: {
        first_name: nameParts[0] || '',
        last_name: nameParts.slice(1).join(' ') || '',
        phone: user?.phone || '',
        email: '',
        address: '',
        profile_photo: user?.profile_photo || null,
      },
    };
  });
  const set = (patch) => setState((s) => ({ ...s, ...patch }));

  useEffect(() => { fetchAll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchAll = async () => {
    set({ loading: true, error: null });
    try {
      const schoolId = getStoredSchoolId();
      const [meData, dashboard, myChildrenRaw, inbox, events] = await Promise.all([
        // Photo du parent + logo école depuis le profil utilisateur connecté
        apiGet('/api/accounts/users/me/').catch(() => null),
        // Endpoint consolidé : moyennes+rang+absences_today+incidents_count par enfant
        apiGet('/api/academics/students/parent-dashboard/').catch(() => null),
        // Liste des enfants avec level_name et school_cycle pour le dropdown
        apiGet('/api/academics/students/my-children/').catch(() => []),
        apiGet('/api/notifications/inbox/').catch(() => []),
        apiGet('/api/notifications/event-notifications/').catch(() => []),
      ]);

      const rawChildren = Array.isArray(myChildrenRaw)
        ? myChildrenRaw
        : (myChildrenRaw?.results || []);
      const myChildren = rawChildren.map(normalizeStudent);
      const firstChildId = myChildren[0]?.id || null;

      // Logo : /me/ → localStorage
      const storedUser = getStoredUser();
      const schoolLogo = meData?.school_logo || storedUser?.school_logo || '';

      // Nom + photo parent depuis /me/ (données fraîches du backend)
      const nameParts = (meData?.full_name || storedUser?.full_name || '').split(' ');

      setState((s) => ({
        ...s,
        school: {
          id: schoolId,
          name: meData?.school_name || storedUser?.school_name || tr('ui.school.myInstitution'),
          type: meData?.school_type || getStoredSchoolType() || 'school',
          logo: schoolLogo,
        },
        // Profile mis à jour depuis le backend (/me/)
        profile: {
          ...s.profile,
          first_name: nameParts[0] || s.profile.first_name,
          last_name: nameParts.slice(1).join(' ') || s.profile.last_name,
          phone: meData?.phone || s.profile.phone,
          profile_photo: meData?.profile_photo || storedUser?.profile_photo || null,
        },
        children: myChildren,
        dashboardData: dashboard,
        announcements: paginated(inbox).map(normalizeInboxItem),
        eventNotifications: Array.isArray(events) ? events : (events?.results || []),
        selectedChildId: firstChildId,
        loading: false,
      }));
    } catch (err) {
      set({ loading: false, error: err?.message || tr('ui.errors.load') });
    }
  };

  const setGlobalSearch = useCallback((q) => set({ globalSearch: q }), []);
  const setSelectedChildId = useCallback((id) => set({ selectedChildId: id }), []);
  const updateProfile = useCallback((data) => {
    setState((s) => ({ ...s, profile: { ...s.profile, ...data } }));
  }, []);

  const markNotificationRead = useCallback(async (id) => {
    try {
      await apiPost(`/api/notifications/event-notifications/${id}/mark-read/`, {});
      setState((s) => ({
        ...s,
        eventNotifications: s.eventNotifications.map((n) =>
          n.id === id ? { ...n, is_read: true } : n
        ),
      }));
    } catch (_) {}
  }, []);

  const myChildren = state.children;

  const selectedChild = useMemo(
    () => myChildren.find((c) => c.id === state.selectedChildId) || myChildren[0] || null,
    [myChildren, state.selectedChildId]
  );

  // Données dashboard de l'enfant actif (period_averages, rank, absences_today, incidents_count)
  const selectedChildDashboard = useMemo(() => {
    if (!state.dashboardData?.children || !selectedChild) return null;
    return state.dashboardData.children.find((c) => c.id === selectedChild.id) || null;
  }, [state.dashboardData, selectedChild]);

  const parentAnnouncements = useMemo(
    () => [...state.announcements].sort((a, b) => new Date(b.published_at) - new Date(a.published_at)),
    [state.announcements]
  );

  // Nombre de notifications non lues (depuis dashboard ou eventNotifications)
  const unreadNotificationCount = useMemo(() => {
    if (state.dashboardData?.unread_notifications != null) {
      return state.dashboardData.unread_notifications;
    }
    return state.eventNotifications.filter((n) => !n.is_read).length;
  }, [state.dashboardData, state.eventNotifications]);

  const gradeAlerts = useMemo(
    () => state.eventNotifications.filter((n) => n.category === 'grade'),
    [state.eventNotifications]
  );

  const unreadGradeAlertCount = useMemo(
    () => gradeAlerts.filter((n) => !n.is_read).length,
    [gradeAlerts]
  );

  const value = useMemo(() => ({
    ...state,
    myChildren,
    selectedChild,
    selectedChildDashboard,
    parentAnnouncements,
    unreadNotificationCount,
    gradeAlerts,
    unreadGradeAlertCount,
    setGlobalSearch,
    setSelectedChildId,
    updateProfile,
    markNotificationRead,
    reload: fetchAll,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [state, myChildren, selectedChild, selectedChildDashboard, parentAnnouncements, unreadNotificationCount, gradeAlerts, unreadGradeAlertCount, setGlobalSearch, setSelectedChildId, updateProfile, markNotificationRead]);

  return <ParentContext.Provider value={value}>{children}</ParentContext.Provider>;
}

export function useParent() {
  const ctx = useContext(ParentContext);
  if (!ctx) throw new Error('useParent must be used within ParentProvider');
  return ctx;
}
