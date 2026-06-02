import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MANAGER_STORAGE_KEY } from '../store/managerStorageKeys';
import { getManagerSeedState } from '../store/managerSeedData';
import { nextId } from '../utils/ids';

const ManagerContext = createContext(null);

const loadState = () => {
  try {
    const raw = localStorage.getItem(MANAGER_STORAGE_KEY);
    if (raw) return { ...getManagerSeedState(), ...JSON.parse(raw) };
  } catch (_) {
    /* ignore */
  }
  return getManagerSeedState();
};

export function ManagerProvider({ children }) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    const { globalSearch, ...persist } = state;
    localStorage.setItem(MANAGER_STORAGE_KEY, JSON.stringify(persist));
  }, [state]);

  const setGlobalSearch = useCallback((q) => {
    setState((s) => ({ ...s, globalSearch: q }));
  }, []);

  const addLevel = useCallback((data) => {
    setState((s) => {
      const item = {
        id: nextId(s.levels),
        name: data.name.trim(),
        order: Number(data.order) || s.levels.length + 1,
      };
      return { ...s, levels: [...s.levels, item] };
    });
  }, []);

  const updateLevel = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      levels: s.levels.map((l) =>
        l.id === id ? { ...l, name: data.name.trim(), order: Number(data.order) || l.order } : l
      ),
    }));
  }, []);

  const deleteLevel = useCallback((id) => {
    setState((s) => ({
      ...s,
      levels: s.levels.filter((l) => l.id !== id),
      sections: s.sections.filter((sec) => sec.level_id !== id),
    }));
  }, []);

  const addSection = useCallback((data) => {
    setState((s) => {
      const item = {
        id: nextId(s.sections),
        name: data.name.trim(),
        level_id: Number(data.level_id),
        capacity: Number(data.capacity) || 30,
      };
      return { ...s, sections: [...s.sections, item] };
    });
  }, []);

  const updateSection = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === id
          ? {
              ...sec,
              name: data.name.trim(),
              level_id: Number(data.level_id),
              capacity: Number(data.capacity) || sec.capacity,
            }
          : sec
      ),
    }));
  }, []);

  const deleteSection = useCallback((id) => {
    setState((s) => ({
      ...s,
      sections: s.sections.filter((sec) => sec.id !== id),
      students: s.students.filter((st) => st.section_id !== id),
    }));
  }, []);

  const addStudent = useCallback((data) => {
    setState((s) => {
      const item = {
        id: nextId(s.students),
        matricule: data.matricule.trim(),
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        section_id: Number(data.section_id),
        parent_phone: data.parent_phone?.trim() || '',
        birth_date: data.birth_date || '',
        gender: data.gender || 'M',
      };
      return { ...s, students: [...s.students, item] };
    });
  }, []);

  const updateStudent = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      students: s.students.map((st) =>
        st.id === id
          ? {
              ...st,
              matricule: data.matricule?.trim() ?? st.matricule,
              first_name: data.first_name?.trim() ?? st.first_name,
              last_name: data.last_name?.trim() ?? st.last_name,
              section_id: Number(data.section_id) || st.section_id,
              parent_phone: data.parent_phone?.trim() ?? st.parent_phone,
              birth_date: data.birth_date ?? st.birth_date,
              gender: data.gender ?? st.gender,
            }
          : st
      ),
    }));
  }, []);

  const deleteStudent = useCallback((id) => {
    setState((s) => ({
      ...s,
      students: s.students.filter((st) => st.id !== id),
      payments: s.payments.filter((p) => p.student_id !== id),
      transferRequests: s.transferRequests.filter((t) => t.student_id !== id),
    }));
  }, []);

  const transferStudent = useCallback((studentId, toSectionId) => {
    setState((s) => ({
      ...s,
      students: s.students.map((st) =>
        st.id === studentId ? { ...st, section_id: Number(toSectionId) } : st
      ),
    }));
  }, []);

  const approveTransferRequest = useCallback((requestId) => {
    setState((s) => {
      const req = s.transferRequests.find((t) => t.id === requestId);
      if (!req) return s;
      return {
        ...s,
        students: s.students.map((st) =>
          st.id === req.student_id ? { ...st, section_id: req.to_section_id } : st
        ),
        transferRequests: s.transferRequests.map((t) =>
          t.id === requestId ? { ...t, status: 'approved' } : t
        ),
      };
    });
  }, []);

  const rejectTransferRequest = useCallback((requestId) => {
    setState((s) => ({
      ...s,
      transferRequests: s.transferRequests.map((t) =>
        t.id === requestId ? { ...t, status: 'rejected' } : t
      ),
    }));
  }, []);

  const addStaff = useCallback((data) => {
    setState((s) => {
      const item = {
        id: nextId(s.staff),
        name: data.name.trim(),
        role: data.role,
        subject: data.subject?.trim() || '',
        phone: data.phone?.trim() || '',
        email: data.email?.trim() || '',
        is_active: true,
        rating: Number(data.rating) || 4,
        hired_at: data.hired_at || new Date().toISOString().slice(0, 10),
      };
      return { ...s, staff: [...s.staff, item] };
    });
  }, []);

  const updateStaff = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      staff: s.staff.map((m) =>
        m.id === id
          ? {
              ...m,
              name: data.name?.trim() ?? m.name,
              role: data.role ?? m.role,
              subject: data.subject?.trim() ?? m.subject,
              phone: data.phone?.trim() ?? m.phone,
              email: data.email?.trim() ?? m.email,
              rating: Number(data.rating) ?? m.rating,
              hired_at: data.hired_at ?? m.hired_at,
            }
          : m
      ),
    }));
  }, []);

  const toggleStaffActive = useCallback((id) => {
    setState((s) => ({
      ...s,
      staff: s.staff.map((m) => (m.id === id ? { ...m, is_active: !m.is_active } : m)),
    }));
  }, []);

  const deleteStaff = useCallback((id) => {
    setState((s) => ({
      ...s,
      staff: s.staff.filter((m) => m.id !== id),
      attendance: s.attendance.filter((a) => !(a.person_type === 'staff' && a.person_id === id)),
    }));
  }, []);

  const addAttendance = useCallback((data) => {
    setState((s) => {
      const item = {
        id: nextId(s.attendance),
        date: data.date,
        person_type: data.person_type,
        person_id: Number(data.person_id),
        status: data.status,
      };
      return { ...s, attendance: [...s.attendance, item] };
    });
  }, []);

  const addFee = useCallback((data) => {
    setState((s) => {
      const item = {
        id: nextId(s.fees),
        label: data.label.trim(),
        amount: Number(data.amount) || 0,
        level_id: data.level_id ? Number(data.level_id) : null,
      };
      return { ...s, fees: [...s.fees, item] };
    });
  }, []);

  const updatePayment = useCallback((id, patch) => {
    setState((s) => ({
      ...s,
      payments: s.payments.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const addAnnouncement = useCallback((data) => {
    const now = new Date().toISOString();
    setState((s) => {
      const item = {
        id: nextId(s.announcements),
        title: data.title.trim(),
        body: data.body.trim(),
        audience: data.audience,
        is_published: Boolean(data.publish),
        published_at: data.publish ? now : null,
        created_at: now,
      };
      return { ...s, announcements: [item, ...s.announcements] };
    });
  }, []);

  const updateAnnouncement = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      announcements: s.announcements.map((a) => {
        if (a.id !== id) return a;
        const publish = data.publish ?? a.is_published;
        return {
          ...a,
          title: data.title?.trim() ?? a.title,
          body: data.body?.trim() ?? a.body,
          audience: data.audience ?? a.audience,
          is_published: publish,
          published_at: publish && !a.published_at ? new Date().toISOString() : a.published_at,
        };
      }),
    }));
  }, []);

  const deleteAnnouncement = useCallback((id) => {
    setState((s) => ({
      ...s,
      announcements: s.announcements.filter((a) => a.id !== id),
    }));
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      setGlobalSearch,
      addLevel,
      updateLevel,
      deleteLevel,
      addSection,
      updateSection,
      deleteSection,
      addStudent,
      updateStudent,
      deleteStudent,
      transferStudent,
      approveTransferRequest,
      rejectTransferRequest,
      addStaff,
      updateStaff,
      toggleStaffActive,
      deleteStaff,
      addAttendance,
      addFee,
      updatePayment,
      addAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
    }),
    [
      state,
      setGlobalSearch,
      addLevel,
      updateLevel,
      deleteLevel,
      addSection,
      updateSection,
      deleteSection,
      addStudent,
      updateStudent,
      deleteStudent,
      transferStudent,
      approveTransferRequest,
      rejectTransferRequest,
      addStaff,
      updateStaff,
      toggleStaffActive,
      deleteStaff,
      addAttendance,
      addFee,
      updatePayment,
      addAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
    ]
  );

  return <ManagerContext.Provider value={value}>{children}</ManagerContext.Provider>;
}

export function useManager() {
  const ctx = useContext(ManagerContext);
  if (!ctx) throw new Error('useManager must be used within ManagerProvider');
  return ctx;
}
