import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost, apiPatch, apiDelete, getStoredSchoolType } from '../utils/api';
import { paginated, normalizeGrade } from '../utils/normalize';
import { tr } from '../i18n/tr';

const TeacherContext = createContext(null);

const normalizeTeacherAssignment = (a) => ({
  id: a.id,
  class_id: a.school_class?.id ?? a.school_class ?? null,
  class_name: a.class_name || a.school_class?.name || '',
  subject_id: a.structured_subject?.id ?? a.structured_subject ?? null,
  subject_name: a.structured_subject_name || a.structured_subject?.name || '',
  period_id: a.period?.id ?? a.period ?? null,
  period_name: a.period_name || a.period?.name || '',
  academic_year_id: a.academic_year?.id ?? a.academic_year ?? null,
  department_name: a.department_name || '',
  specialty_name: a.specialty_name || '',
  level_name: a.level_name || a.school_class?.level?.name || '',
  cycle_name: a.cycle_name || '',
});

const emptyState = {
  school: { id: null, name: '', type: 'school' },
  profile: { name: '', phone: '', email: '', subject: '', specialization: '' },
  assignments: [],
  formOptions: [],   /* GET /api/operations/grades/teacher-form-options/ */
  academicYear: null,
  periods: [],
  classes: [],
  subjects: [],
  classStudents: [],
  grades: [],
  schedule: [],
  homework: [],
  announcements: [],
  evaluations: [],
  structuredSubjects: [],
  selectedClassId: null,
  globalSearch: '',
  loading: true,
  error: null,
};

export function TeacherProvider({ children }) {
  const [state, setState] = useState(() => ({
    ...emptyState,
    school: { ...emptyState.school, type: getStoredSchoolType() || 'school' },
  }));
  const set = (patch) => setState((s) => ({ ...s, ...patch }));

  useEffect(() => { fetchAll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchAll = async () => {
    set({ loading: true, error: null });
    try {
      const [meData, assignmentsRaw, academicYearsRaw, gradesRaw, teacherFormOpts] = await Promise.all([
        apiGet('/api/accounts/users/me/').catch(() => null),
        apiGet('/api/academics/teaching-assignments/').catch(() => []),
        apiGet('/api/academics/academic-years/').catch(() => []),
        apiGet('/api/operations/grades/').catch(() => []),
        apiGet('/api/operations/grades/teacher-form-options/').catch(() => []),
      ]);

      // School info from me endpoint
      const schoolData = meData?.school || meData?.school_info || null;
      const schoolType = schoolData?.school_type || schoolData?.type || getStoredSchoolType() || 'school';

      // Academic year active
      const allYears = paginated(academicYearsRaw);
      const activeYear = allYears.find((y) => y.is_current || y.is_active) || allYears[0] || null;

      // Assignments
      const assignments = paginated(assignmentsRaw).map(normalizeTeacherAssignment);

      // Unique classes from assignments
      const classesMap = {};
      assignments.forEach((a) => {
        if (a.class_id && !classesMap[a.class_id]) {
          classesMap[a.class_id] = {
            id: a.class_id,
            name: a.class_name,
            level_name: a.level_name,
            cycle_name: a.cycle_name,
            department_name: a.department_name,
            specialty_name: a.specialty_name,
          };
        }
      });

      // Unique subjects from assignments
      const subjectsMap = {};
      assignments.forEach((a) => {
        if (a.subject_id && !subjectsMap[a.subject_id]) {
          subjectsMap[a.subject_id] = {
            id: a.subject_id,
            name: a.subject_name,
          };
        }
      });

      const profile = {
        name: meData?.full_name || meData?.phone || '',
        phone: meData?.phone || '',
        email: meData?.email || '',
        subject: assignments[0]?.subject_name || '',
        specialization: '',
      };

      /* Normaliser teacher-form-options */
      const formOptions = (Array.isArray(teacherFormOpts) ? teacherFormOpts : []).map((o) => ({
        assignment_id:    o.assignment_id,
        class_id:         o.school_class?.id,
        class_name:       o.school_class?.name || '',
        school_type:      o.school_class?.school_type || 'school',
        subject_id:       o.structured_subject?.id,
        subject_name:     o.structured_subject?.name || '',
        subject_mode:     o.structured_subject?.mode || 'school',
        coefficient:      o.structured_subject?.coefficient,
        academic_year_id: o.academic_year?.id,
        academic_year_name: o.academic_year?.name || '',
        periods:          (o.periods || []).map((p) => ({ id: p.id, name: p.name, period_type: p.period_type, order: p.order })),
      }));

      set({
        school: schoolData
          ? { id: schoolData.id, name: schoolData.name, type: schoolType }
          : { id: null, name: tr('ui.school.myInstitution'), type: schoolType },
        profile,
        assignments,
        formOptions,
        academicYear: activeYear,
        periods: [],
        classes: Object.values(classesMap),
        subjects: Object.values(subjectsMap),
        grades: paginated(gradesRaw).map(normalizeGrade),
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: err?.message || tr('ui.errors.load') });
    }
  };

  const fetchProgressCards = useCallback(async (structured_subject_id, period_id, academic_year_id) => {
    if (!structured_subject_id || !period_id) return { cards: [] };
    const params = new URLSearchParams();
    params.set('structured_subject_id', structured_subject_id);
    params.set('period_id', period_id);
    const yearId = academic_year_id || state.academicYear?.id;
    if (yearId) params.set('academic_year_id', yearId);
    const data = await apiGet(`/api/operations/grades/teacher-class-progress-cards/?${params.toString()}`);
    return data || { cards: [] };
  }, [state.academicYear]);

  const fetchGradebook = useCallback(async (class_id, structured_subject_id, period_id, academic_year_id) => {
    const yearId = academic_year_id || state.academicYear?.id;

    // Étape 2 : liste des élèves
    const sp = new URLSearchParams();
    if (structured_subject_id) sp.set('structured_subject_id', String(structured_subject_id));
    if (yearId) sp.set('academic_year_id', String(yearId));

    // Étape 3 : notes existantes — seulement academic_year_id + period_id
    const gp = new URLSearchParams();
    if (yearId) gp.set('academic_year_id', String(yearId));
    if (period_id) gp.set('period_id', String(period_id));

    const [studentsRaw, gradesRaw] = await Promise.all([
      apiGet(`/api/operations/grades/teacher-students/?${sp}`),
      period_id
        ? apiGet(`/api/operations/grades/?${gp}`).catch(() => [])
        : Promise.resolve([]),
    ]);

    const students  = Array.isArray(studentsRaw) ? studentsRaw : (studentsRaw?.results || []);
    const allGrades = Array.isArray(gradesRaw)   ? gradesRaw   : (gradesRaw?.results  || []);

    // Détecter school_type depuis les form options (plus fiable que state.school)
    const opt = state.formOptions?.find((o) => String(o.subject_id) === String(structured_subject_id));
    const schoolType  = opt?.school_type || state.school?.type || 'school';
    const isUniversity = schoolType === 'university';
    const form_fields  = isUniversity ? ['test_1', 'exam'] : ['test_1', 'test_2', 'test_3', 'exam'];

    // Index des notes par student_id
    // Format réel : [{ student: 12, type: 'test', test_number: 1, value: '14.50' }, { type: 'exam', ... }]
    const gradesMap = {};
    allGrades.forEach((g) => {
      const sid = String(g.student?.id ?? g.student);
      if (!gradesMap[sid]) gradesMap[sid] = {};
      if (g.type === 'test' && g.test_number === 1) gradesMap[sid].test_1 = g.value;
      else if (g.type === 'test' && g.test_number === 2) gradesMap[sid].test_2 = g.value;
      else if (g.type === 'test' && g.test_number === 3) gradesMap[sid].test_3 = g.value;
      else if (g.type === 'exam') gradesMap[sid].exam = g.value;
    });

    const rows = students.map((s) => {
      const g = gradesMap[String(s.id)] || {};
      return {
        student_id:          s.id,
        full_name:           s.full_name,
        registration_number: s.registration_number,
        call_number:         s.call_number,
        class_name:          s.current_class_name,
        profile_photo:       s.profile_photo || null,
        values: {
          test_1: g.test_1 ?? null,
          test_2: g.test_2 ?? null,
          test_3: g.test_3 ?? null,
          exam:   g.exam   ?? null,
        },
        actions: { can_add: true, can_edit: true },
      };
    });

    return { rows, form_fields, school_type: schoolType };
  }, [state.academicYear, state.school, state.formOptions]);

  const saveBatchGrades = useCallback(async (data) => {
    return apiPost('/api/operations/grades/teacher-batch/', data);
  }, []);

  const setGlobalSearch = useCallback((q) => set({ globalSearch: q }), []);
  const setSelectedClassId = useCallback((id) => set({ selectedClassId: id }), []);

  const updateProfile = useCallback((data) => {
    setState((s) => ({ ...s, profile: { ...s.profile, ...data } }));
  }, []);

  // Notes
  const addGrade = useCallback(async (data) => {
    const isUniversity = state.school.type === 'university';
    const body = {
      student: Number(data.student_id),
      subject: Number(data.subject_id || data.subject),
      academic_year: data.academic_year,
      period: data.period_id || data.period,
      type: data.type,
      value: String(data.score ?? data.value),
      ...(data.test_number && !isUniversity ? { test_number: data.test_number } : {}),
      ...(isUniversity && (data.structured_subject_id || data.structured_subject)
        ? { structured_subject: Number(data.structured_subject_id || data.structured_subject) }
        : {}),
    };
    const created = await apiPost('/api/operations/grades/', body);
    setState((s) => ({ ...s, grades: [...s.grades, normalizeGrade(created)] }));
  }, [state.school.type]);

  const updateGrade = useCallback(async (id, data) => {
    const body = { value: String(data.score ?? data.value) };
    const updated = await apiPatch(`/api/operations/grades/${id}/`, body);
    setState((s) => ({ ...s, grades: s.grades.map((g) => (g.id === id ? normalizeGrade(updated) : g)) }));
  }, []);

  const deleteGrade = useCallback(async (id) => {
    await apiDelete(`/api/operations/grades/${id}/`);
    setState((s) => ({ ...s, grades: s.grades.filter((g) => g.id !== id) }));
  }, []);

  const publishGrade = useCallback((id) => {
    setState((s) => ({ ...s, grades: s.grades.map((g) => (g.id === id ? { ...g, status: 'published' } : g)) }));
  }, []);

  const addEvaluation = useCallback((data) => {
    setState((s) => {
      const existing = s.evaluations.find(
        (e) => e.student_id === Number(data.student_id) && e.class_id === Number(data.class_id) && e.term === data.term
      );
      if (existing) {
        return { ...s, evaluations: s.evaluations.map((e) => (e.id === existing.id ? { ...e, ...data } : e)) };
      }
      return { ...s, evaluations: [...s.evaluations, { id: Date.now(), ...data }] };
    });
  }, []);

  const addHomework = useCallback((data) => {
    const item = { id: Date.now(), ...data, created_at: new Date().toISOString().slice(0, 10), submissions: [] };
    setState((s) => ({ ...s, homework: [...s.homework, item] }));
  }, []);

  const reviewHomeworkSubmission = useCallback((homeworkId, studentId, patch) => {
    setState((s) => ({
      ...s,
      homework: s.homework.map((h) =>
        h.id !== homeworkId
          ? h
          : { ...h, submissions: h.submissions.map((sub) => (sub.student_id === studentId ? { ...sub, ...patch } : sub)) }
      ),
    }));
  }, []);

  const getClassStudents = useCallback(
    (classId) => state.classStudents.filter((s) => s.class_id === classId),
    [state.classStudents]
  );

  const selectedClass = useMemo(
    () => state.classes.find((c) => c.id === state.selectedClassId) || state.classes[0] || null,
    [state.classes, state.selectedClassId]
  );

  const teacherAnnouncements = useMemo(
    () => [...state.announcements].sort((a, b) => new Date(b.published_at) - new Date(a.published_at)),
    [state.announcements]
  );

  const value = useMemo(() => ({
    ...state,
    selectedClass,
    teacherAnnouncements,
    setGlobalSearch,
    setSelectedClassId,
    updateProfile,
    addGrade,
    updateGrade,
    publishGrade,
    deleteGrade,
    addEvaluation,
    addHomework,
    reviewHomeworkSubmission,
    getClassStudents,
    fetchProgressCards,
    fetchGradebook,
    saveBatchGrades,
    reload: fetchAll,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [state, selectedClass, teacherAnnouncements, setGlobalSearch, setSelectedClassId, updateProfile, addGrade, updateGrade, publishGrade, deleteGrade, addEvaluation, addHomework, reviewHomeworkSubmission, getClassStudents, fetchProgressCards, fetchGradebook, saveBatchGrades]);

  return <TeacherContext.Provider value={value}>{children}</TeacherContext.Provider>;
}

export function useTeacher() {
  const ctx = useContext(TeacherContext);
  if (!ctx) throw new Error('useTeacher must be used within TeacherProvider');
  return ctx;
}
