import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost, apiPatch, apiDelete, getStoredSchoolId, getStoredUser, getStoredSchoolType } from '../utils/api';
import { paginated, normalizeStudent, normalizeUser, normalizeClass, normalizeAbsence, normalizeAnnouncement, normalizeInboxItem, normalizeTransferRequest } from '../utils/normalize';
import { tr } from '../i18n/tr';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
function toAbsoluteLogo(url) {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

const ManagerContext = createContext(null);

const makeEmptyState = () => ({
  school: { id: null, name: '', type: getStoredSchoolType() || 'school', logo: null },
  academicYear: null,
  levels: [], sections: [], students: [], staff: [],
  attendance: [], announcements: [], sentAnnouncements: [],
  transferRequests: [], specialtyRequests: [],
  universityStats: null,
  globalSearch: '', loading: true, error: null,
});

const normalizeSpecialtyRequest = (r) => ({
  id: r.id,
  student_id: r.student?.id ?? r.student ?? null,
  student_name: r.student?.full_name || '',
  from_specialty_id: r.from_specialty?.id ?? r.from_specialty ?? null,
  from_specialty_name: r.from_specialty?.name || '—',
  to_specialty_id: r.to_specialty?.id ?? r.to_specialty ?? null,
  to_specialty_name: r.to_specialty?.name || '—',
  status: r.status || 'pending',
  reason: r.reason || '',
  created_at: r.created_at || '',
});

export function ManagerProvider({ children }) {
  const [state, setState] = useState(makeEmptyState);
  const set = (patch) => setState((s) => ({ ...s, ...patch }));

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    set({ loading: true, error: null });
    try {
      const schoolId = getStoredSchoolId();
      const storedUser = getStoredUser();

      const [schoolData, classes, students, users, absences, inbox, sentAnn, transfers, specialtyReqs, univStats, levels, years] = await Promise.all([
        schoolId ? apiGet(`/api/schools/${schoolId}/`).catch(() => null) : Promise.resolve(null),
        apiGet('/api/academics/classes/'),
        apiGet('/api/academics/students/'),
        apiGet('/api/accounts/users/'),
        apiGet('/api/operations/absences/').catch(() => []),
        apiGet('/api/notifications/inbox/').catch(() => []),
        apiGet('/api/notifications/announcements/').catch(() => []),
        apiGet('/api/academics/class-change-requests/').catch(() => []),
        apiGet('/api/academics/specialty-change-requests/').catch(() => []),
        apiGet('/api/academics/university-director-dashboard/cards/').catch(() => null),
        apiGet('/api/academics/levels/').catch(() => []),
        apiGet('/api/academics/academic-years/').catch(() => []),
      ]);

      const activeYear = paginated(years).find((y) => y.is_active) || paginated(years)[0] || null;

      set({
        school: schoolData
          ? {
              id: schoolData.id,
              name: schoolData.name,
              type: schoolData.school_type || getStoredSchoolType() || 'school',
              logo: toAbsoluteLogo(schoolData.logo),
              director_name: schoolData.director?.full_name || schoolData.director?.name || '',
            }
          : { id: schoolId, name: storedUser?.school_name || tr('ui.school.myInstitution'), type: getStoredSchoolType() || 'school', logo: toAbsoluteLogo(storedUser?.school_logo), director_name: '' },
        academicYear: activeYear,
        sections: paginated(classes).map(normalizeClass),
        students: paginated(students).map(normalizeStudent),
        staff: paginated(users).map(normalizeUser),
        attendance: paginated(absences).map(normalizeAbsence),
        announcements: paginated(inbox).map(normalizeInboxItem),
        sentAnnouncements: paginated(sentAnn).map(normalizeAnnouncement),
        transferRequests: paginated(transfers).map(normalizeTransferRequest),
        specialtyRequests: paginated(specialtyReqs).map(normalizeSpecialtyRequest),
        universityStats: univStats,
        levels: paginated(levels).map((l) => ({ id: l.id, name: l.name, order: l.order || 0, school_cycle: l.school_cycle })),
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: err?.message || tr('ui.errors.load') });
    }
  };

  const setGlobalSearch = useCallback((q) => set({ globalSearch: q }), []);

  // Sections (classes)
  const addSection = useCallback(async (data) => {
    const schoolId = getStoredSchoolId();
    const body = { school: schoolId, name: data.name.trim(), level: Number(data.level_id), academic_year: data.academic_year || state.academicYear?.id, capacity: Number(data.capacity) || null };
    const created = await apiPost('/api/academics/classes/', body);
    setState((s) => ({ ...s, sections: [...s.sections, normalizeClass(created)] }));
  }, [state.academicYear]);

  const updateSection = useCallback(async (id, data) => {
    const updated = await apiPatch(`/api/academics/classes/${id}/`, data);
    setState((s) => ({ ...s, sections: s.sections.map((sec) => (sec.id === id ? normalizeClass(updated) : sec)) }));
  }, []);

  const deleteSection = useCallback(async (id) => {
    await apiDelete(`/api/academics/classes/${id}/`);
    setState((s) => ({ ...s, sections: s.sections.filter((sec) => sec.id !== id) }));
  }, []);

  // Étudiants
  const addStudent = useCallback(async (data) => {
    const schoolId = getStoredSchoolId();
    const body = { school: schoolId, full_name: `${data.first_name || ''} ${data.last_name || ''}`.trim() || data.full_name, gender: data.gender === 'M' ? 'male' : 'female', birth_date: data.birth_date || null, registration_number: data.matricule || '', current_class: Number(data.section_id), academic_year: data.academic_year || state.academicYear?.id, ...(data.parent_ids?.[0] ? { parent: data.parent_ids[0] } : {}) };
    const created = await apiPost('/api/academics/students/', body);
    setState((s) => ({ ...s, students: [...s.students, normalizeStudent(created)] }));
  }, [state.academicYear]);

  const updateStudent = useCallback(async (id, data) => {
    const body = {};
    if (data.first_name || data.last_name) body.full_name = `${data.first_name || ''} ${data.last_name || ''}`.trim();
    if (data.section_id) body.current_class = Number(data.section_id);
    if (data.gender) body.gender = data.gender === 'M' ? 'male' : 'female';
    if (data.birth_date) body.birth_date = data.birth_date;
    if (data.matricule) body.registration_number = data.matricule;
    const updated = await apiPatch(`/api/academics/students/${id}/`, body);
    setState((s) => ({ ...s, students: s.students.map((st) => (st.id === id ? normalizeStudent(updated) : st)) }));
  }, []);

  const deleteStudent = useCallback(async (id) => {
    await apiPatch(`/api/academics/students/${id}/`, { is_active: false });
    setState((s) => ({ ...s, students: s.students.filter((st) => st.id !== id) }));
  }, []);

  const transferStudent = useCallback(async (studentId, toSectionId) => {
    await apiPatch(`/api/academics/students/${studentId}/`, { current_class: Number(toSectionId) });
    setState((s) => ({ ...s, students: s.students.map((st) => (st.id === studentId ? { ...st, section_id: Number(toSectionId), class_id: Number(toSectionId) } : st)) }));
  }, []);

  // Demandes de changement de classe (école)
  const approveTransferRequest = useCallback(async (requestId) => {
    await apiPost(`/api/academics/class-change-requests/${requestId}/approve/`, {});
    setState((s) => ({ ...s, transferRequests: s.transferRequests.map((t) => (t.id === requestId ? { ...t, status: 'approved' } : t)) }));
  }, []);

  const rejectTransferRequest = useCallback(async (requestId) => {
    await apiPost(`/api/academics/class-change-requests/${requestId}/reject/`, {});
    setState((s) => ({ ...s, transferRequests: s.transferRequests.map((t) => (t.id === requestId ? { ...t, status: 'rejected' } : t)) }));
  }, []);

  // Demandes de changement de spécialité (université)
  const approveSpecialtyRequest = useCallback(async (requestId) => {
    await apiPost(`/api/academics/specialty-change-requests/${requestId}/approve/`, {});
    setState((s) => ({ ...s, specialtyRequests: s.specialtyRequests.map((r) => (r.id === requestId ? { ...r, status: 'approved' } : r)) }));
  }, []);

  const rejectSpecialtyRequest = useCallback(async (requestId) => {
    await apiPost(`/api/academics/specialty-change-requests/${requestId}/reject/`, {});
    setState((s) => ({ ...s, specialtyRequests: s.specialtyRequests.map((r) => (r.id === requestId ? { ...r, status: 'rejected' } : r)) }));
  }, []);

  // Personnel
  const addStaff = useCallback(async (data) => {
    if (!data.phone || !data.password || data.password.length < 6) throw new Error(tr('ui.errors.phonePasswordRequired'));
    const body = { phone: data.phone.trim(), password: data.password, full_name: data.name?.trim() || '', role: data.role };
    const created = await apiPost('/api/accounts/users/', body);
    setState((s) => ({ ...s, staff: [...s.staff, normalizeUser(created)] }));
    return created;
  }, []);

  const updateStaff = useCallback((id, data) => {
    setState((s) => ({ ...s, staff: s.staff.map((m) => (m.id === id ? { ...m, ...data } : m)) }));
  }, []);

  const toggleStaffActive = useCallback(async (id) => {
    const member = state.staff.find((m) => m.id === id);
    if (!member) return;
    const url = member.is_active ? `/api/accounts/users/${id}/deactivate/` : `/api/accounts/users/${id}/activate/`;
    await apiPost(url, {}).catch(() => null);
    setState((s) => ({ ...s, staff: s.staff.map((m) => (m.id === id ? { ...m, is_active: !m.is_active } : m)) }));
  }, [state.staff]);

  const deleteStaff = useCallback(async (id) => {
    await apiPost(`/api/accounts/users/${id}/delete/`, {});
    setState((s) => ({ ...s, staff: s.staff.filter((m) => m.id !== id) }));
  }, []);

  // Présences
  const addAttendance = useCallback(async (data) => {
    const body = { student: Number(data.person_id), date: data.date, is_justified: data.status === 'justified' };
    const created = await apiPost('/api/operations/absences/', body);
    setState((s) => ({ ...s, attendance: [...s.attendance, normalizeAbsence(created)] }));
  }, []);

  // Annonces
  const addAnnouncement = useCallback(async (data) => {
    const body = { title: data.title.trim(), message: (data.body || data.message || '').trim(), target_audience: data.audience || data.target_audience || 'parents' };
    const created = await apiPost('/api/notifications/announcements/', body);
    setState((s) => ({ ...s, sentAnnouncements: [normalizeAnnouncement(created), ...s.sentAnnouncements] }));
  }, []);

  const updateAnnouncement = useCallback(async (id, data) => {
    const body = {};
    if (data.message || data.body) body.message = (data.message || data.body).trim();
    if (data.title) body.title = data.title.trim();
    if (data.audience || data.target_audience) body.target_audience = data.audience || data.target_audience;
    const updated = await apiPatch(`/api/notifications/announcements/${id}/`, body);
    setState((s) => ({ ...s, sentAnnouncements: s.sentAnnouncements.map((a) => (a.id === id ? normalizeAnnouncement(updated) : a)) }));
  }, []);

  const deleteAnnouncement = useCallback(async (id) => {
    await apiDelete(`/api/notifications/announcements/${id}/`);
    setState((s) => ({ ...s, sentAnnouncements: s.sentAnnouncements.filter((a) => a.id !== id) }));
  }, []);

  // Niveaux
  const addLevel = useCallback(async (data) => {
    const body = { name: data.name.trim(), order: Number(data.order) || 1, school_cycle: data.school_cycle || 'college' };
    const created = await apiPost('/api/academics/levels/', body);
    const item = { id: created.id, name: created.name, order: created.order, school_cycle: created.school_cycle };
    setState((s) => ({ ...s, levels: [...s.levels, item] }));
    return item;
  }, []);

  const updateLevel = useCallback(async (id, data) => {
    const updated = await apiPatch(`/api/academics/levels/${id}/`, data);
    setState((s) => ({ ...s, levels: s.levels.map((l) => (l.id === id ? { ...l, ...updated } : l)) }));
  }, []);

  const deleteLevel = useCallback(async (id) => {
    await apiDelete(`/api/academics/levels/${id}/`);
    setState((s) => ({ ...s, levels: s.levels.filter((l) => l.id !== id) }));
  }, []);

  const value = useMemo(() => ({
    ...state,
    setGlobalSearch,
    addLevel, updateLevel, deleteLevel,
    addSection, updateSection, deleteSection,
    addStudent, updateStudent, deleteStudent, transferStudent,
    approveTransferRequest, rejectTransferRequest,
    approveSpecialtyRequest, rejectSpecialtyRequest,
    addStaff, updateStaff, toggleStaffActive, deleteStaff,
    addAttendance,
    addAnnouncement, updateAnnouncement, deleteAnnouncement,
    reload: fetchAll,
  }), [state, setGlobalSearch, addLevel, updateLevel, deleteLevel, addSection, updateSection, deleteSection, addStudent, updateStudent, deleteStudent, transferStudent, approveTransferRequest, rejectTransferRequest, approveSpecialtyRequest, rejectSpecialtyRequest, addStaff, updateStaff, toggleStaffActive, deleteStaff, addAttendance, addAnnouncement, updateAnnouncement, deleteAnnouncement]);

  return <ManagerContext.Provider value={value}>{children}</ManagerContext.Provider>;
}

export function useManager() {
  const ctx = useContext(ManagerContext);
  if (!ctx) throw new Error('useManager must be used within ManagerProvider');
  return ctx;
}
