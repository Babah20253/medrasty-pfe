import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { PARENT_STORAGE_KEY } from '../store/parentStorageKeys';
import { getParentSeedState } from '../store/parentSeedData';

const ParentContext = createContext(null);

const loadState = () => {
  try {
    const raw = localStorage.getItem(PARENT_STORAGE_KEY);
    if (raw) return { ...getParentSeedState(), ...JSON.parse(raw) };
  } catch (_) {
    /* ignore */
  }
  return getParentSeedState();
};

export function ParentProvider({ children }) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    const { globalSearch, ...persist } = state;
    localStorage.setItem(PARENT_STORAGE_KEY, JSON.stringify(persist));
  }, [state]);

  const setGlobalSearch = useCallback((q) => {
    setState((s) => ({ ...s, globalSearch: q }));
  }, []);

  const setSelectedChildId = useCallback((id) => {
    setState((s) => ({ ...s, selectedChildId: id }));
  }, []);

  const updateProfile = useCallback((data) => {
    setState((s) => ({
      ...s,
      profile: {
        ...s.profile,
        first_name: data.first_name?.trim() ?? s.profile.first_name,
        last_name: data.last_name?.trim() ?? s.profile.last_name,
        phone: data.phone?.trim() ?? s.profile.phone,
        email: data.email?.trim() ?? s.profile.email,
        address: data.address?.trim() ?? s.profile.address,
      },
    }));
  }, []);

  const myChildren = state.children;
  const selectedChild =
    myChildren.find((c) => c.id === state.selectedChildId) || myChildren[0] || null;

  const getChildAttendance = useCallback(
    (studentId) =>
      state.attendance
        .filter((a) => a.student_id === studentId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.attendance]
  );

  const getChildGrades = useCallback(
    (studentId) => state.grades.filter((g) => g.student_id === studentId),
    [state.grades]
  );

  const getChildSchedule = useCallback(
    (studentId) => state.schedules.filter((s) => s.student_id === studentId),
    [state.schedules]
  );

  const getChildHomework = useCallback(
    (studentId) => state.homework.filter((h) => h.student_id === studentId),
    [state.homework]
  );

  const parentAnnouncements = useMemo(
    () =>
      state.announcements
        .filter((a) => a.audience === 'parents' || a.audience === 'all')
        .sort((a, b) => new Date(b.published_at) - new Date(a.published_at)),
    [state.announcements]
  );

  const value = useMemo(
    () => ({
      ...state,
      myChildren,
      selectedChild,
      parentAnnouncements,
      setGlobalSearch,
      setSelectedChildId,
      updateProfile,
      getChildAttendance,
      getChildGrades,
      getChildSchedule,
      getChildHomework,
    }),
    [
      state,
      myChildren,
      selectedChild,
      parentAnnouncements,
      setGlobalSearch,
      setSelectedChildId,
      updateProfile,
      getChildAttendance,
      getChildGrades,
      getChildSchedule,
      getChildHomework,
    ]
  );

  return <ParentContext.Provider value={value}>{children}</ParentContext.Provider>;
}

export function useParent() {
  const ctx = useContext(ParentContext);
  if (!ctx) throw new Error('useParent must be used within ParentProvider');
  return ctx;
}
