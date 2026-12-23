import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost, apiPatch, apiDelete, getStoredUser, getStoredSchoolId, getStoredSchoolType } from '../utils/api';
import { paginated, normalizeStudent, normalizeClass, normalizeAbsence, normalizeIncident, normalizeAnnouncement, normalizeInboxItem } from '../utils/normalize';
import { tr } from '../i18n/tr';

const SupervisorContext = createContext(null);

const emptyState = {
  school: { id: null, name: '', type: 'school' },
  profile: { name: '', phone: '', assignment: '', shift: 'Matin', email: '' },
  supervisedClasses: [], students: [],
  studentAttendance: [], disciplineNotes: [],
  teacherAttendance: [], supervisionShifts: [], activities: [],
  sentAnnouncements: [], announcements: [],
  selectedClassId: null, globalSearch: '',
  loading: true, error: null,
};

export function SupervisorProvider({ children }) {
  const [state, setState] = useState(() => {
    const user = getStoredUser();
    return {
      ...emptyState,
      school: { ...emptyState.school, type: getStoredSchoolType() || 'school' },
      profile: { name: user?.full_name || '', phone: user?.phone || '', assignment: '', shift: 'Matin', email: '' },
    };
  });
  const set = (patch) => setState((s) => ({ ...s, ...patch }));

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    set({ loading: true, error: null });
    try {
      const schoolId = getStoredSchoolId();
      const storedUser = getStoredUser();

      const [schoolData, classes, students, absences, incidents, sentAnn, inbox] = await Promise.all([
        schoolId ? apiGet(`/api/schools/${schoolId}/`).catch(() => null) : Promise.resolve(null),
        apiGet('/api/academics/classes/'),
        apiGet('/api/academics/students/'),
        apiGet('/api/operations/absences/'),
        apiGet('/api/operations/incidents/'),
        apiGet('/api/notifications/announcements/'),
        apiGet('/api/notifications/inbox/'),
      ]);
      set({
        school: schoolData
          ? { id: schoolData.id, name: schoolData.name, type: schoolData.school_type || getStoredSchoolType() || 'school' }
          : { id: schoolId, name: tr('ui.school.myInstitution'), type: getStoredSchoolType() || 'school' },
        profile: {
          name: storedUser?.full_name || '',
          phone: storedUser?.phone || '',
          assignment: '', shift: 'Matin', email: '',
        },
        supervisedClasses: paginated(classes).map(normalizeClass),
        students: paginated(students).map(normalizeStudent),
        studentAttendance: paginated(absences).map(normalizeAbsence),
        disciplineNotes: paginated(incidents).map(normalizeIncident),
        sentAnnouncements: paginated(sentAnn).map(normalizeAnnouncement),
        announcements: paginated(inbox).map(normalizeInboxItem),
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: err?.message || tr('ui.errors.load') });
    }
  };

  const setGlobalSearch = useCallback((q) => set({ globalSearch: q }), []);
  const setSelectedClassId = useCallback((id) => set({ selectedClassId: id }), []);

  const updateProfile = useCallback((data) => {
    setState((s) => ({ ...s, profile: { ...s.profile, ...data } }));
  }, []);

  // Absences
  const recordStudentAttendance = useCallback(async (data) => {
    const existing = state.studentAttendance.find(
      (a) => a.student_id === Number(data.student_id) && a.date === data.date
    );
    if (existing) {
      const updated = await apiPatch(`/api/operations/absences/${existing.id}/`, { is_justified: data.status === 'justified' });
      setState((s) => ({ ...s, studentAttendance: s.studentAttendance.map((a) => (a.id === existing.id ? normalizeAbsence(updated) : a)) }));
    } else {
      const body = { student: Number(data.student_id), date: data.date, is_justified: data.status === 'justified' };
      const created = await apiPost('/api/operations/absences/', body);
      setState((s) => ({ ...s, studentAttendance: [...s.studentAttendance, normalizeAbsence(created)] }));
    }
  }, [state.studentAttendance]);

  const deleteAbsence = useCallback(async (id) => {
    await apiDelete(`/api/operations/absences/${id}/`);
    setState((s) => ({ ...s, studentAttendance: s.studentAttendance.filter((a) => a.id !== id) }));
  }, []);

  // Incidents disciplinaires
  const addDisciplineNote = useCallback(async (data) => {
    const body = {
      student: Number(data.student_id),
      title: data.type || 'Incident',
      description: data.note?.trim() || data.description?.trim() || '',
      severity: data.severity || 'medium',
      date: data.date || new Date().toISOString().slice(0, 10),
    };
    const created = await apiPost('/api/operations/incidents/', body);
    setState((s) => ({ ...s, disciplineNotes: [...s.disciplineNotes, normalizeIncident(created)] }));
  }, []);

  const updateDisciplineNote = useCallback(async (id, data) => {
    const updated = await apiPatch(`/api/operations/incidents/${id}/`, data);
    setState((s) => ({ ...s, disciplineNotes: s.disciplineNotes.map((n) => (n.id === id ? normalizeIncident(updated) : n)) }));
  }, []);

  const deleteDisciplineNote = useCallback(async (id) => {
    await apiDelete(`/api/operations/incidents/${id}/`);
    setState((s) => ({ ...s, disciplineNotes: s.disciplineNotes.filter((n) => n.id !== id) }));
  }, []);

  // Annonces envoyées
  const sendAnnouncement = useCallback(async (data) => {
    const body = {
      title: data.title.trim(),
      message: data.body?.trim() || data.message?.trim() || '',
      target_audience: data.audience || 'parents',
      ...(data.school_class ? { school_class: Number(data.school_class) } : {}),
      ...(data.target_classes?.length ? { school_class: Number(data.target_classes[0]) } : {}),
    };
    const created = await apiPost('/api/notifications/announcements/', body);
    setState((s) => ({ ...s, sentAnnouncements: [normalizeAnnouncement(created), ...s.sentAnnouncements] }));
  }, []);

  const updateAnnouncement = useCallback(async (id, data) => {
    const body = {};
    if (data.message || data.body) body.message = (data.message || data.body).trim();
    const updated = await apiPatch(`/api/notifications/announcements/${id}/`, body);
    setState((s) => ({ ...s, sentAnnouncements: s.sentAnnouncements.map((a) => (a.id === id ? normalizeAnnouncement(updated) : a)) }));
  }, []);

  const deleteAnnouncement = useCallback(async (id) => {
    await apiDelete(`/api/notifications/announcements/${id}/`);
    setState((s) => ({ ...s, sentAnnouncements: s.sentAnnouncements.filter((a) => a.id !== id) }));
  }, []);

  // Shifts locaux
  const addSupervisionShift = useCallback((data) => {
    setState((s) => ({ ...s, supervisionShifts: [...s.supervisionShifts, { id: Date.now(), ...data }] }));
  }, []);

  const addActivity = useCallback((data) => {
    setState((s) => ({ ...s, activities: [...s.activities, { id: Date.now(), status: 'planned', ...data }] }));
  }, []);

  const updateTeacherAttendance = useCallback((id, status) => {
    setState((s) => ({ ...s, teacherAttendance: s.teacherAttendance.map((a) => (a.id === id ? { ...a, status } : a)) }));
  }, []);

  const selectedClass = useMemo(
    () => state.supervisedClasses.find((c) => c.id === state.selectedClassId) || state.supervisedClasses[0] || null,
    [state.supervisedClasses, state.selectedClassId]
  );

  const receivedAnnouncements = useMemo(
    () => state.announcements.sort((a, b) => new Date(b.published_at) - new Date(a.published_at)),
    [state.announcements]
  );

  const getClassStudents = useCallback(
    (classId) => state.students.filter((s) => s.class_id === classId),
    [state.students]
  );

  const value = useMemo(() => ({
    ...state, selectedClass, receivedAnnouncements,
    setGlobalSearch, setSelectedClassId, updateProfile,
    recordStudentAttendance, deleteAbsence,
    addDisciplineNote, updateDisciplineNote, deleteDisciplineNote,
    updateTeacherAttendance, addSupervisionShift, addActivity,
    sendAnnouncement, updateAnnouncement, deleteAnnouncement,
    getClassStudents, reload: fetchAll,
  }), [state, selectedClass, receivedAnnouncements, setGlobalSearch, setSelectedClassId, updateProfile, recordStudentAttendance, deleteAbsence, addDisciplineNote, updateDisciplineNote, deleteDisciplineNote, updateTeacherAttendance, addSupervisionShift, addActivity, sendAnnouncement, updateAnnouncement, deleteAnnouncement, getClassStudents]);

  return <SupervisorContext.Provider value={value}>{children}</SupervisorContext.Provider>;
}

export function useSupervisor() {
  const ctx = useContext(SupervisorContext);
  if (!ctx) throw new Error('useSupervisor must be used within SupervisorProvider');
  return ctx;
}
