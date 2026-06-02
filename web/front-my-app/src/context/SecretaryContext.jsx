import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SECRETARY_STORAGE_KEY } from '../store/secretaryStorageKeys';
import { getSecretarySeedState } from '../store/secretarySeedData';
import { nextId } from '../utils/ids';
import { mergeParentIdsByPhone, normalizePhone } from '../utils/phone';

const SecretaryContext = createContext(null);

const loadState = () => {
  try {
    const raw = localStorage.getItem(SECRETARY_STORAGE_KEY);
    if (raw) return { ...getSecretarySeedState(), ...JSON.parse(raw) };
  } catch (_) {
    /* ignore */
  }
  return getSecretarySeedState();
};

const syncParentStudentLinks = (students, parents) => {
  const parentMap = parents.map((p) => ({
    ...p,
    student_ids: students.filter((s) => s.parent_ids?.includes(p.id)).map((s) => s.id),
  }));
  return parentMap;
};

export function SecretaryProvider({ children }) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    const { globalSearch, ...persist } = state;
    localStorage.setItem(SECRETARY_STORAGE_KEY, JSON.stringify(persist));
  }, [state]);

  const setGlobalSearch = useCallback((q) => {
    setState((s) => ({ ...s, globalSearch: q }));
  }, []);

  const addStudent = useCallback((data) => {
    setState((s) => {
      const parentPhone = data.parent_phone?.trim() || '';
      const parentIds = mergeParentIdsByPhone(data.parent_ids, s.parents, parentPhone);
      const item = {
        id: nextId(s.students),
        matricule: data.matricule.trim(),
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        birth_date: data.birth_date || '',
        gender: data.gender || 'M',
        section_id: Number(data.section_id),
        parent_ids: parentIds,
        parent_phone: parentPhone,
        address: data.address?.trim() || '',
        enrollment_date: data.enrollment_date || new Date().toISOString().slice(0, 10),
      };
      const students = [...s.students, item];
      const parents = syncParentStudentLinks(students, s.parents);
      return { ...s, students, parents };
    });
  }, []);

  const updateStudent = useCallback((id, data) => {
    setState((s) => {
      const students = s.students.map((st) => {
        if (st.id !== id) return st;
        const parentPhone =
          data.parent_phone !== undefined ? data.parent_phone.trim() : st.parent_phone || '';
        const parentIds = data.parent_ids
          ? mergeParentIdsByPhone(data.parent_ids, s.parents, parentPhone)
          : mergeParentIdsByPhone(st.parent_ids, s.parents, parentPhone);

        return {
          ...st,
          matricule: data.matricule?.trim() ?? st.matricule,
          first_name: data.first_name?.trim() ?? st.first_name,
          last_name: data.last_name?.trim() ?? st.last_name,
          birth_date: data.birth_date ?? st.birth_date,
          gender: data.gender ?? st.gender,
          section_id: Number(data.section_id) || st.section_id,
          parent_ids: parentIds,
          parent_phone: parentPhone,
          address: data.address?.trim() ?? st.address,
          enrollment_date: data.enrollment_date ?? st.enrollment_date,
        };
      });
      const parents = syncParentStudentLinks(students, s.parents);
      return { ...s, students, parents };
    });
  }, []);

  const deleteStudent = useCallback((id) => {
    setState((s) => {
      const students = s.students.filter((st) => st.id !== id);
      const parents = syncParentStudentLinks(students, s.parents);
      return { ...s, students, parents };
    });
  }, []);

  const addParent = useCallback((data) => {
    setState((s) => {
      const studentIds = (data.student_ids || []).map(Number).filter(Boolean);
      const newId = nextId(s.parents);
      const parentPhoneNorm = normalizePhone(data.phone);

      const students = s.students.map((st) => {
        const ids = new Set(st.parent_ids || []);
        if (studentIds.includes(st.id)) ids.add(newId);
        if (parentPhoneNorm && normalizePhone(st.parent_phone) === parentPhoneNorm) {
          ids.add(newId);
        }
        return { ...st, parent_ids: [...ids] };
      });
      const item = {
        id: newId,
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        phone: data.phone?.trim() || '',
        email: data.email?.trim() || '',
        address: data.address?.trim() || '',
        student_ids: studentIds,
      };
      const parents = syncParentStudentLinks(students, [...s.parents, item]);
      return { ...s, students, parents };
    });
  }, []);

  const updateParent = useCallback((id, data) => {
    setState((s) => {
      const parents = s.parents.map((p) =>
        p.id === id
          ? {
              ...p,
              first_name: data.first_name?.trim() ?? p.first_name,
              last_name: data.last_name?.trim() ?? p.last_name,
              phone: data.phone?.trim() ?? p.phone,
              email: data.email?.trim() ?? p.email,
              address: data.address?.trim() ?? p.address,
              student_ids: data.student_ids
                ? data.student_ids.map(Number).filter(Boolean)
                : p.student_ids,
            }
          : p
      );
      let students = [...s.students];
      if (data.student_ids) {
        const studentIds = data.student_ids.map(Number).filter(Boolean);
        students = students.map((st) => {
          const hasParent = studentIds.includes(st.id);
          const ids = new Set(st.parent_ids || []);
          if (hasParent) ids.add(id);
          else ids.delete(id);
          return { ...st, parent_ids: [...ids] };
        });
      }
      const parentsSynced = syncParentStudentLinks(students, parents);
      return { ...s, parents: parentsSynced, students };
    });
  }, []);

  const deleteParent = useCallback((id) => {
    setState((s) => {
      const parents = s.parents.filter((p) => p.id !== id);
      const students = s.students.map((st) => ({
        ...st,
        parent_ids: (st.parent_ids || []).filter((pid) => pid !== id),
      }));
      return { ...s, parents, students };
    });
  }, []);

  const addTeacher = useCallback((data) => {
    setState((s) => ({
      ...s,
      teachers: [
        ...s.teachers,
        {
          id: nextId(s.teachers),
          name: data.name.trim(),
          subject: data.subject?.trim() || '',
          specialization: data.specialization?.trim() || '',
          phone: data.phone?.trim() || '',
          email: data.email?.trim() || '',
          hired_at: data.hired_at || new Date().toISOString().slice(0, 10),
          section_ids: (data.section_ids || []).map(Number).filter(Boolean),
        },
      ],
    }));
  }, []);

  const updateTeacher = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      teachers: s.teachers.map((t) =>
        t.id === id
          ? {
              ...t,
              name: data.name?.trim() ?? t.name,
              subject: data.subject?.trim() ?? t.subject,
              specialization: data.specialization?.trim() ?? t.specialization,
              phone: data.phone?.trim() ?? t.phone,
              email: data.email?.trim() ?? t.email,
              hired_at: data.hired_at ?? t.hired_at,
              section_ids: data.section_ids
                ? data.section_ids.map(Number).filter(Boolean)
                : t.section_ids || [],
            }
          : t
      ),
    }));
  }, []);

  const deleteTeacher = useCallback((id) => {
    setState((s) => ({
      ...s,
      teachers: s.teachers.filter((t) => t.id !== id),
    }));
  }, []);

  const addSupervisor = useCallback((data) => {
    setState((s) => ({
      ...s,
      supervisors: [
        ...s.supervisors,
        {
          id: nextId(s.supervisors),
          name: data.name.trim(),
          assignment: data.assignment?.trim() || '',
          shift: data.shift || 'Matin',
          phone: data.phone?.trim() || '',
          email: data.email?.trim() || '',
          hired_at: data.hired_at || new Date().toISOString().slice(0, 10),
          section_ids: (data.section_ids || []).map(Number).filter(Boolean),
        },
      ],
    }));
  }, []);

  const updateSupervisor = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      supervisors: s.supervisors.map((sup) =>
        sup.id === id
          ? {
              ...sup,
              name: data.name?.trim() ?? sup.name,
              assignment: data.assignment?.trim() ?? sup.assignment,
              shift: data.shift ?? sup.shift,
              phone: data.phone?.trim() ?? sup.phone,
              email: data.email?.trim() ?? sup.email,
              hired_at: data.hired_at ?? sup.hired_at,
              section_ids: data.section_ids
                ? data.section_ids.map(Number).filter(Boolean)
                : sup.section_ids || [],
            }
          : sup
      ),
    }));
  }, []);

  const deleteSupervisor = useCallback((id) => {
    setState((s) => ({
      ...s,
      supervisors: s.supervisors.filter((sup) => sup.id !== id),
    }));
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      setGlobalSearch,
      addStudent,
      updateStudent,
      deleteStudent,
      addParent,
      updateParent,
      deleteParent,
      addTeacher,
      updateTeacher,
      deleteTeacher,
      addSupervisor,
      updateSupervisor,
      deleteSupervisor,
    }),
    [
      state,
      setGlobalSearch,
      addStudent,
      updateStudent,
      deleteStudent,
      addParent,
      updateParent,
      deleteParent,
      addTeacher,
      updateTeacher,
      deleteTeacher,
      addSupervisor,
      updateSupervisor,
      deleteSupervisor,
    ]
  );

  return <SecretaryContext.Provider value={value}>{children}</SecretaryContext.Provider>;
}

export function useSecretary() {
  const ctx = useContext(SecretaryContext);
  if (!ctx) throw new Error('useSecretary must be used within SecretaryProvider');
  return ctx;
}
