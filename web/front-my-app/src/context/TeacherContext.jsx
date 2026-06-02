import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TEACHER_STORAGE_KEY } from '../store/teacherStorageKeys';
import { getTeacherSeedState } from '../store/teacherSeedData';
import { nextId } from '../utils/ids';

const TeacherContext = createContext(null);

const loadState = () => {
  try {
    const raw = localStorage.getItem(TEACHER_STORAGE_KEY);
    if (raw) return { ...getTeacherSeedState(), ...JSON.parse(raw) };
  } catch (_) {
    /* ignore */
  }
  return getTeacherSeedState();
};

export function TeacherProvider({ children }) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    const { globalSearch, ...persist } = state;
    localStorage.setItem(TEACHER_STORAGE_KEY, JSON.stringify(persist));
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
        phone: data.phone?.trim() ?? s.profile.phone,
        email: data.email?.trim() ?? s.profile.email,
        specialization: data.specialization?.trim() ?? s.profile.specialization,
      },
    }));
  }, []);

  const addGrade = useCallback((data) => {
    setState((s) => {
      const item = {
        id: nextId(s.grades),
        student_id: Number(data.student_id),
        class_id: Number(data.class_id),
        subject: data.subject || s.profile.subject,
        term: data.term.trim(),
        type: data.type,
        score: Number(data.score),
        max_score: Number(data.max_score) || 20,
        status: data.publish ? 'published' : 'draft',
        comment: data.comment?.trim() || '',
        updated_at: new Date().toISOString().slice(0, 10),
      };
      return { ...s, grades: [...s.grades, item] };
    });
  }, []);

  const updateGrade = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      grades: s.grades.map((g) =>
        g.id === id
          ? {
              ...g,
              score: Number(data.score) ?? g.score,
              max_score: Number(data.max_score) || g.max_score,
              term: data.term?.trim() ?? g.term,
              type: data.type ?? g.type,
              status: data.status ?? g.status,
              comment: data.comment?.trim() ?? g.comment,
              updated_at: new Date().toISOString().slice(0, 10),
            }
          : g
      ),
    }));
  }, []);

  const publishGrade = useCallback((id) => {
    setState((s) => ({
      ...s,
      grades: s.grades.map((g) =>
        g.id === id ? { ...g, status: 'published', updated_at: new Date().toISOString().slice(0, 10) } : g
      ),
    }));
  }, []);

  const addEvaluation = useCallback((data) => {
    setState((s) => {
      const existing = s.evaluations.find(
        (e) =>
          e.student_id === Number(data.student_id) &&
          e.class_id === Number(data.class_id) &&
          e.term === data.term
      );
      if (existing) {
        return {
          ...s,
          evaluations: s.evaluations.map((e) =>
            e.id === existing.id
              ? {
                  ...e,
                  academic_note: data.academic_note?.trim() ?? e.academic_note,
                  behaviour_note: data.behaviour_note?.trim() ?? e.behaviour_note,
                }
              : e
          ),
        };
      }
      const item = {
        id: nextId(s.evaluations),
        student_id: Number(data.student_id),
        class_id: Number(data.class_id),
        term: data.term.trim(),
        academic_note: data.academic_note?.trim() || '',
        behaviour_note: data.behaviour_note?.trim() || '',
        created_at: new Date().toISOString().slice(0, 10),
      };
      return { ...s, evaluations: [...s.evaluations, item] };
    });
  }, []);

  const addHomework = useCallback((data) => {
    setState((s) => {
      const classId = Number(data.class_id);
      const students = s.classStudents.filter((st) => st.class_id === classId);
      const item = {
        id: nextId(s.homework),
        class_id: classId,
        subject: data.subject || s.profile.subject,
        title: data.title.trim(),
        description: data.description?.trim() || '',
        due_date: data.due_date,
        created_at: new Date().toISOString().slice(0, 10),
        submissions: students.map((st) => ({
          student_id: st.id,
          status: 'pending',
          grade: null,
          feedback: '',
        })),
      };
      return { ...s, homework: [...s.homework, item] };
    });
  }, []);

  const reviewHomeworkSubmission = useCallback((homeworkId, studentId, patch) => {
    setState((s) => ({
      ...s,
      homework: s.homework.map((h) =>
        h.id !== homeworkId
          ? h
          : {
              ...h,
              submissions: h.submissions.map((sub) =>
                sub.student_id === studentId
                  ? {
                      ...sub,
                      status: patch.status ?? sub.status,
                      grade: patch.grade != null ? Number(patch.grade) : sub.grade,
                      feedback: patch.feedback?.trim() ?? sub.feedback,
                    }
                  : sub
              ),
            }
      ),
    }));
  }, []);

  const selectedClass =
    state.classes.find((c) => c.id === state.selectedClassId) || state.classes[0] || null;

  const teacherAnnouncements = useMemo(
    () =>
      state.announcements
        .filter((a) => a.audience === 'teachers' || a.audience === 'all')
        .sort((a, b) => new Date(b.published_at) - new Date(a.published_at)),
    [state.announcements]
  );

  const getClassStudents = useCallback(
    (classId) => state.classStudents.filter((s) => s.class_id === classId),
    [state.classStudents]
  );

  const value = useMemo(
    () => ({
      ...state,
      selectedClass,
      teacherAnnouncements,
      setGlobalSearch,
      setSelectedClassId,
      updateProfile,
      addGrade,
      updateGrade,
      publishGrade,
      addEvaluation,
      addHomework,
      reviewHomeworkSubmission,
      getClassStudents,
    }),
    [
      state,
      selectedClass,
      teacherAnnouncements,
      setGlobalSearch,
      setSelectedClassId,
      updateProfile,
      addGrade,
      updateGrade,
      publishGrade,
      addEvaluation,
      addHomework,
      reviewHomeworkSubmission,
      getClassStudents,
    ]
  );

  return <TeacherContext.Provider value={value}>{children}</TeacherContext.Provider>;
}

export function useTeacher() {
  const ctx = useContext(TeacherContext);
  if (!ctx) throw new Error('useTeacher must be used within TeacherProvider');
  return ctx;
}
