import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SUPERVISOR_STORAGE_KEY } from '../store/supervisorStorageKeys';
import { getSupervisorSeedState } from '../store/supervisorSeedData';
import { nextId } from '../utils/ids';

const SupervisorContext = createContext(null);

const loadState = () => {
  try {
    const raw = localStorage.getItem(SUPERVISOR_STORAGE_KEY);
    if (raw) return { ...getSupervisorSeedState(), ...JSON.parse(raw) };
  } catch (_) {
    /* ignore */
  }
  return getSupervisorSeedState();
};

export function SupervisorProvider({ children }) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    const { globalSearch, ...persist } = state;
    localStorage.setItem(SUPERVISOR_STORAGE_KEY, JSON.stringify(persist));
  }, [state]);

  const setGlobalSearch = useCallback((q) => {
    setState((s) => ({ ...s, globalSearch: q }));
  }, []);

  const setSelectedClassId = useCallback((id) => {
    setState((s) => ({ ...s, selectedClassId: id }));
  }, []);

  const updateProfile = useCallback((data) => {
    setState((s) => ({
      ...s,
      profile: {
        ...s.profile,
        name: data.name?.trim() ?? s.profile.name,
        assignment: data.assignment?.trim() ?? s.profile.assignment,
        shift: data.shift ?? s.profile.shift,
        phone: data.phone?.trim() ?? s.profile.phone,
        email: data.email?.trim() ?? s.profile.email,
      },
    }));
  }, []);

  const recordStudentAttendance = useCallback((data) => {
    setState((s) => {
      const existing = s.studentAttendance.find(
        (a) => a.student_id === Number(data.student_id) && a.date === data.date
      );
      if (existing) {
        return {
          ...s,
          studentAttendance: s.studentAttendance.map((a) =>
            a.id === existing.id ? { ...a, status: data.status } : a
          ),
        };
      }
      const item = {
        id: nextId(s.studentAttendance),
        student_id: Number(data.student_id),
        date: data.date,
        status: data.status,
      };
      return { ...s, studentAttendance: [...s.studentAttendance, item] };
    });
  }, []);

  const addDisciplineNote = useCallback((data) => {
    setState((s) => ({
      ...s,
      disciplineNotes: [
        ...s.disciplineNotes,
        {
          id: nextId(s.disciplineNotes),
          student_id: Number(data.student_id),
          date: data.date || new Date().toISOString().slice(0, 10),
          type: data.type,
          note: data.note.trim(),
          severity: data.severity || 'medium',
        },
      ],
    }));
  }, []);

  const updateTeacherAttendance = useCallback((id, status) => {
    setState((s) => ({
      ...s,
      teacherAttendance: s.teacherAttendance.map((a) =>
        a.id === id ? { ...a, status } : a
      ),
    }));
  }, []);

  const addSupervisionShift = useCallback((data) => {
    setState((s) => ({
      ...s,
      supervisionShifts: [
        ...s.supervisionShifts,
        {
          id: nextId(s.supervisionShifts),
          date: data.date,
          task: data.task.trim(),
          time: data.time.trim(),
          zone: data.zone?.trim() || '',
        },
      ],
    }));
  }, []);

  const addActivity = useCallback((data) => {
    setState((s) => ({
      ...s,
      activities: [
        ...s.activities,
        {
          id: nextId(s.activities),
          title: data.title.trim(),
          date: data.date,
          type: data.type,
          status: data.status || 'planned',
          classes: data.classes || [],
        },
      ],
    }));
  }, []);

  const sendAnnouncement = useCallback((data) => {
    const now = new Date().toISOString();
    setState((s) => ({
      ...s,
      sentAnnouncements: [
        {
          id: nextId(s.sentAnnouncements) + 100,
          title: data.title.trim(),
          body: data.body.trim(),
          audience: data.audience,
          target_classes: (data.target_classes || []).map(Number),
          published_at: now,
        },
        ...s.sentAnnouncements,
      ],
    }));
  }, []);

  const selectedClass =
    state.supervisedClasses.find((c) => c.id === state.selectedClassId) ||
    state.supervisedClasses[0] ||
    null;

  const receivedAnnouncements = useMemo(
    () =>
      state.announcements
        .filter((a) => a.audience === 'supervisors' || a.audience === 'all')
        .sort((a, b) => new Date(b.published_at) - new Date(a.published_at)),
    [state.announcements]
  );

  const getClassStudents = useCallback(
    (classId) => state.students.filter((s) => s.class_id === classId),
    [state.students]
  );

  const value = useMemo(
    () => ({
      ...state,
      selectedClass,
      receivedAnnouncements,
      setGlobalSearch,
      setSelectedClassId,
      updateProfile,
      recordStudentAttendance,
      addDisciplineNote,
      updateTeacherAttendance,
      addSupervisionShift,
      addActivity,
      sendAnnouncement,
      getClassStudents,
    }),
    [
      state,
      selectedClass,
      receivedAnnouncements,
      setGlobalSearch,
      setSelectedClassId,
      updateProfile,
      recordStudentAttendance,
      addDisciplineNote,
      updateTeacherAttendance,
      addSupervisionShift,
      addActivity,
      sendAnnouncement,
      getClassStudents,
    ]
  );

  return <SupervisorContext.Provider value={value}>{children}</SupervisorContext.Provider>;
}

export function useSupervisor() {
  const ctx = useContext(SupervisorContext);
  if (!ctx) throw new Error('useSupervisor must be used within SupervisorProvider');
  return ctx;
}
