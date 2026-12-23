import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost, apiPatch, apiDelete, apiUpload, getStoredSchoolId, getStoredSchoolType, getStoredSecretaryScope } from '../utils/api';
import { paginated, normalizeStudent, normalizeUser, normalizeClass, normalizeTransferRequest, normalizeAssignment } from '../utils/normalize';
import { tr } from '../i18n/tr';

/** Construit les query params de périmètre pour un secrétaire spécialisé */
function buildScopeQuery(scope) {
  if (!scope || scope.is_general) return '';
  const p = new URLSearchParams();
  if (scope.school_cycle)  p.set('school_cycle',  scope.school_cycle);
  if (scope.specialty_id)  p.set('specialty_id',  scope.specialty_id);
  else if (scope.department_id) p.set('department_id', scope.department_id);
  const s = p.toString();
  return s ? `?${s}` : '';
}

const SecretaryContext = createContext(null);

const makeEmptyState = () => ({
  school: { id: null, name: '', type: getStoredSchoolType() || 'school' },
  academicYear: null,
  sections: [],
  students: [], parents: [], teachers: [], supervisors: [],
  assignments: [],
  classChangeRequests: [], specialtyChangeRequests: [],
  formOptions: { levels: [], departments: [], specialties: [], cycles: [], subjects: [] },
  universityStats: null,
  secretaryStats: null,
  globalSearch: '', loading: true, error: null,
});

const normalizeParent = (u) => ({
  id: u.id,
  name: u.full_name || u.name || '',
  full_name: u.full_name || u.name || '',
  phone: u.phone || '',
  is_active: u.is_active !== false,
  role: 'parent',
});

const normalizeTeacher = (u) => ({ ...normalizeUser(u) });
const normalizeSupervisor = (u) => ({ ...normalizeUser(u) });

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

export function SecretaryProvider({ children }) {
  const [state, setState] = useState(makeEmptyState);
  const set = (patch) => setState((s) => ({ ...s, ...patch }));

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    set({ loading: true, error: null });
    try {
      const schoolId = getStoredSchoolId();
      const scope = getStoredSecretaryScope();
      const q = buildScopeQuery(scope);

      const [meData, students, users, years, classes, classReqs, specialtyReqs, assignments, classFormOpts, assignFormOpts, secretaryStats, studentFormOpts, subjectsData] = await Promise.all([
        apiGet('/api/accounts/users/me/').catch(() => null),
        apiGet(`/api/academics/students/${q}`).catch(() => []),
        apiGet(`/api/accounts/users/${q}`).catch(() => []),
        apiGet('/api/academics/academic-years/').catch(() => []),
        apiGet(`/api/academics/classes/${q}`).catch(() => []),
        apiGet(`/api/academics/class-change-requests/${q}`).catch(() => []),
        apiGet(`/api/academics/specialty-change-requests/${q}`).catch(() => []),
        apiGet(`/api/academics/teaching-assignments/${q}`).catch(() => []),
        apiGet('/api/academics/classes/form-options/').catch(() => null),
        apiGet('/api/academics/teaching-assignments/form-options/').catch(() => null),
        apiGet(`/api/academics/secretary-dashboard/stats/${q}`).catch(() => null),
        apiGet('/api/academics/students/form-options/').catch(() => null),
        apiGet('/api/academics/subjects/').catch(() => null),
      ]);

      const allUsers = paginated(users);
      const activeYear = paginated(years).find((y) => y.is_active) || paginated(years)[0] || null;
      const schoolData = meData?.school || null;
      const schoolType = schoolData?.school_type || getStoredSchoolType() || 'school';

      set({
        school: schoolData
          ? { id: schoolData.id, name: schoolData.name, type: schoolType }
          : { id: schoolId, name: tr('ui.school.mySchool'), type: getStoredSchoolType() || 'school' },
        academicYear: activeYear,
        sections: paginated(classes).map(normalizeClass),
        students: paginated(students).map(normalizeStudent),
        parents: allUsers.filter((u) => u.role === 'parent').map(normalizeParent),
        teachers: allUsers.filter((u) => u.role === 'teacher').map(normalizeTeacher),
        supervisors: allUsers.filter((u) => u.role === 'supervisor').map(normalizeSupervisor),
        assignments: paginated(assignments).map(normalizeAssignment),
        classChangeRequests: paginated(classReqs).map(normalizeTransferRequest),
        specialtyChangeRequests: paginated(specialtyReqs).map(normalizeSpecialtyRequest),
        formOptions: {
          /* Pour école : cycle_levels viennent de /students/form-options/ */
          levels: schoolType !== 'university'
            ? (studentFormOpts?.cycle_levels || [])
            : (classFormOpts?.cycle_levels || classFormOpts?.levels || []),
          cycleLevels: classFormOpts?.cycle_levels || [],
          departments: classFormOpts?.departments || [],
          specialties: classFormOpts?.specialties || [],
          cycles: schoolType !== 'university'
            ? (studentFormOpts?.cycles || []).map((c) => ({ id: c.id, value: c.id, name: c.name }))
            : (classFormOpts?.cycles || []).filter((c) => !c.institution_type || c.institution_type === 'university'),
          subjects: paginated(subjectsData).length
            ? paginated(subjectsData).map((s) => ({ id: s.id, name: s.name, level_id: s.level ?? s.cycle_level ?? null }))
            : (assignFormOpts?.subjects || []),
          periods: assignFormOpts?.periods || [],
          modules: assignFormOpts?.modules || [],
          structuredSubjects: assignFormOpts?.structured_subjects || [],
        },
        universityStats: null,
        secretaryStats,
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: err?.message || tr('ui.errors.load') });
    }
  };

  const setGlobalSearch = useCallback((q) => set({ globalSearch: q }), []);

  /* ——— Sections (classes) ——— */
  const addSection = useCallback(async (data) => {
    const schoolId = getStoredSchoolId();
    const isUniversity = state.school.type === 'university';
    const base = {
      school: schoolId,
      name: data.name.trim(),
      academic_year: data.academic_year || state.academicYear?.id,
      ...(data.capacity ? { capacity: Number(data.capacity) } : {}),
    };
    const body = isUniversity
      ? {
          ...base,
          ...(data.department ? { department: Number(data.department) } : {}),
          ...(data.specialty  ? { specialty: Number(data.specialty) }  : {}),
          ...(data.cycle      ? { cycle: Number(data.cycle) }          : {}),
          ...(data.level_id   ? { cycle_level: Number(data.level_id) } : {}),
        }
      : {
          ...base,
          ...(data.cycle   ? { cycle:       Number(data.cycle) }   : {}),
          ...(data.level_id ? { cycle_level: Number(data.level_id) } : {}),
        };
    const created = await apiPost('/api/academics/classes/', body);
    setState((s) => ({ ...s, sections: [...s.sections, normalizeClass(created)] }));
  }, [state.academicYear, state.school.type]);

  const updateSection = useCallback(async (id, data) => {
    const body = {};
    if (data.name) body.name = data.name.trim();
    if (data.capacity) body.capacity = Number(data.capacity);
    const updated = await apiPatch(`/api/academics/classes/${id}/`, body);
    setState((s) => ({ ...s, sections: s.sections.map((sec) => (sec.id === id ? normalizeClass(updated) : sec)) }));
  }, []);

  const deleteSection = useCallback(async (id) => {
    await apiDelete(`/api/academics/classes/${id}/`);
    setState((s) => ({ ...s, sections: s.sections.filter((sec) => sec.id !== id) }));
  }, []);

  /* ——— Étudiants ——— */
  const addStudent = useCallback(async (data) => {
    const schoolId = getStoredSchoolId();
    const isUniversity = state.school.type === 'university';
    const fd = new FormData();
    fd.append('school', schoolId);
    fd.append('full_name', data.full_name || `${data.first_name || ''} ${data.last_name || ''}`.trim());
    fd.append('gender', data.gender === 'M' ? 'male' : 'female');
    if (data.birth_date) fd.append('birth_date', data.birth_date);
    fd.append('registration_number', data.matricule || '');
    fd.append('current_class', Number(data.section_id));
    fd.append('academic_year', data.academic_year || state.academicYear?.id);
    fd.append('student_type', isUniversity ? 'etudiant_universite' : 'eleve_ecole');
    if (data.nni) fd.append('nni', data.nni);
    if (data.profile_photo instanceof File) fd.append('profile_photo', data.profile_photo);
    if (isUniversity) {
      if (data.department)       fd.append('department',   Number(data.department));
      if (data.specialty_id)     fd.append('specialty',    Number(data.specialty_id));
      if (data.cycle)            fd.append('cycle',        Number(data.cycle));
      if (data.level_id)         fd.append('cycle_level',  Number(data.level_id));
      if (data.student_phone)    fd.append('student_phone', data.student_phone);
      if (data.student_password) fd.append('student_password', data.student_password);
    } else {
      if (data.parent_id) fd.append('parent', Number(data.parent_id));
      if (data.parent_name && data.parent_phone) {
        fd.append('parent_name', data.parent_name);
        fd.append('parent_phone', data.parent_phone);
        if (data.parent_password) fd.append('parent_password', data.parent_password);
      }
    }
    const created = await apiUpload('/api/academics/students/', fd, 'POST');
    setState((s) => ({ ...s, students: [...s.students, normalizeStudent(created)] }));
  }, [state.academicYear, state.school.type]);

  const updateStudent = useCallback(async (id, data) => {
    if (data.profile_photo instanceof File) {
      const fd = new FormData();
      if (data.full_name)  fd.append('full_name', data.full_name);
      if (data.section_id) fd.append('current_class', Number(data.section_id));
      if (data.gender)     fd.append('gender', data.gender === 'M' ? 'male' : 'female');
      if (data.birth_date) fd.append('birth_date', data.birth_date);
      if (data.matricule)  fd.append('registration_number', data.matricule);
      if (data.parent_id)  fd.append('parent', Number(data.parent_id));
      if (data.nni !== undefined) fd.append('nni', data.nni);
      fd.append('profile_photo', data.profile_photo);
      const updated = await apiUpload(`/api/academics/students/${id}/`, fd);
      setState((s) => ({ ...s, students: s.students.map((st) => (st.id === id ? normalizeStudent(updated) : st)) }));
    } else {
      const body = {};
      if (data.full_name)  body.full_name           = data.full_name;
      if (data.section_id) body.current_class       = Number(data.section_id);
      if (data.gender)     body.gender              = data.gender === 'M' ? 'male' : 'female';
      if (data.birth_date) body.birth_date          = data.birth_date;
      if (data.matricule)  body.registration_number = data.matricule;
      if (data.parent_id)  body.parent              = Number(data.parent_id);
      if (data.nni !== undefined) body.nni          = data.nni;
      const updated = await apiPatch(`/api/academics/students/${id}/`, body);
      setState((s) => ({ ...s, students: s.students.map((st) => (st.id === id ? normalizeStudent(updated) : st)) }));
    }
  }, []);

  const deleteStudent = useCallback(async (id) => {
    await apiDelete(`/api/academics/students/${id}/`);
    setState((s) => ({ ...s, students: s.students.filter((st) => st.id !== id) }));
  }, []);

  /* ——— Personnel (teachers + supervisors) ——— */
  const addStaff = useCallback(async (data) => {
    if (!data.phone || !data.password || data.password.length < 6)
      throw new Error(tr('ui.errors.phonePasswordRequired'));
    const body = { phone: data.phone.trim(), password: data.password, full_name: data.name?.trim() || '', role: data.role };
    const created = await apiPost('/api/accounts/users/', body);
    const norm = normalizeUser(created);
    setState((s) => ({
      ...s,
      teachers: data.role === 'teacher' ? [...s.teachers, norm] : s.teachers,
      supervisors: data.role === 'supervisor' ? [...s.supervisors, norm] : s.supervisors,
      parents: data.role === 'parent' ? [...s.parents, normalizeParent(created)] : s.parents,
    }));
    return created;
  }, []);

  const updateStaff = useCallback(async (id, data) => {
    const body = {};
    if (data.name)     body.full_name = data.name.trim();
    if (data.phone)    body.phone     = data.phone.trim();
    if (data.role)     body.role      = data.role;
    if (data.password) body.password  = data.password;
    const updated = await apiPatch(`/api/accounts/users/${id}/`, body);
    const norm = normalizeUser(updated);
    setState((s) => ({
      ...s,
      teachers:    s.teachers.map((t)   => (t.id === id ? norm : t)),
      supervisors: s.supervisors.map((sup) => (sup.id === id ? norm : sup)),
    }));
  }, []);

  const toggleStaffActive = useCallback(async (id, role) => {
    const list = role === 'teacher' ? state.teachers : state.supervisors;
    const member = list.find((m) => m.id === id);
    if (!member) return;
    const url = member.is_active ? `/api/accounts/users/${id}/deactivate/` : `/api/accounts/users/${id}/activate/`;
    await apiPost(url, {}).catch(() => null);
    const update = (arr) => arr.map((m) => (m.id === id ? { ...m, is_active: !m.is_active } : m));
    setState((s) => ({
      ...s,
      teachers: role === 'teacher' ? update(s.teachers) : s.teachers,
      supervisors: role === 'supervisor' ? update(s.supervisors) : s.supervisors,
    }));
  }, [state.teachers, state.supervisors]);

  const deleteStaff = useCallback(async (id, role) => {
    await apiPost(`/api/accounts/users/${id}/delete/`, {});
    setState((s) => ({
      ...s,
      teachers: role === 'teacher' ? s.teachers.filter((t) => t.id !== id) : s.teachers,
      supervisors: role === 'supervisor' ? s.supervisors.filter((sup) => sup.id !== id) : s.supervisors,
    }));
  }, []);

  /* ——— Affectations ——— */
  const addAssignment = useCallback(async (data) => {
    const isUniversity = state.school.type === 'university';
    const body = isUniversity
      ? {
          teacher:             Number(data.teacher_id),
          school_class:        Number(data.class_id),
          structured_subject:  Number(data.structured_subject_id),
          academic_year:       Number(data.academic_year_id) || state.academicYear?.id,
          department:          Number(data.department)  || undefined,
          specialty:           Number(data.specialty)   || undefined,
          cycle:               Number(data.cycle)       || undefined,
          cycle_level:         Number(data.level_id)    || undefined,
        }
      : {
          teacher:            Number(data.teacher_id),
          school_class:       Number(data.class_id),
          structured_subject: Number(data.structured_subject_id || data.subject_id),
          cycle:              Number(data.cycle)    || undefined,
          cycle_level:        Number(data.level_id) || undefined,
          academic_year:      Number(data.academic_year_id) || state.academicYear?.id,
        };
    const created = await apiPost('/api/academics/teaching-assignments/', body);
    setState((s) => ({ ...s, assignments: [...s.assignments, normalizeAssignment(created)] }));
  }, [state.academicYear, state.school.type]);

  const deleteAssignment = useCallback(async (id) => {
    await apiDelete(`/api/academics/teaching-assignments/${id}/`);
    setState((s) => ({ ...s, assignments: s.assignments.filter((a) => a.id !== id) }));
  }, []);

  /* ——— Recherche prof par téléphone ——— */
  const findTeacherByPhone = useCallback(async (phone) => {
    const data = await apiGet(`/api/academics/teaching-assignments/find-teacher-by-phone/?phone=${phone}`);
    /* Réponse : { teacher: { id: TeacherProfile.id, user_id: User.id, ... } } */
    return data?.teacher ?? data ?? null;
  }, []);

  /* ——— Recherche parent par téléphone ——— */
  const findParentByPhone = useCallback(async (phone) => {
    const data = await apiGet(`/api/academics/students/find-parent-by-phone/?phone=${phone}`).catch(() => null);
    if (!data) return null;
    return { id: data.id, full_name: data.full_name, phone: data.phone };
  }, []);

  /* ——— Demandes de changement ——— */
  const createClassChangeRequest = useCallback(async (data) => {
    const body = {
      student: Number(data.student_id),
      from_class: Number(data.from_class_id),
      to_class: Number(data.to_class_id),
      reason: data.reason || '',
    };
    const created = await apiPost('/api/academics/class-change-requests/', body);
    setState((s) => ({ ...s, classChangeRequests: [normalizeTransferRequest(created), ...s.classChangeRequests] }));
  }, []);

  const createSpecialtyChangeRequest = useCallback(async (data) => {
    const body = {
      student: Number(data.student_id),
      from_specialty: Number(data.from_specialty_id),
      to_specialty: Number(data.to_specialty_id),
      reason: data.reason || '',
    };
    const created = await apiPost('/api/academics/specialty-change-requests/', body);
    setState((s) => ({ ...s, specialtyChangeRequests: [normalizeSpecialtyRequest(created), ...s.specialtyChangeRequests] }));
  }, []);

  const secretaryScope = useMemo(() => getStoredSecretaryScope(), []);

  const value = useMemo(() => ({
    ...state,
    secretaryScope,
    setGlobalSearch,
    addSection, updateSection, deleteSection,
    addStudent, updateStudent, deleteStudent,
    addStaff, updateStaff, toggleStaffActive, deleteStaff,
    findTeacherByPhone, findParentByPhone,
    addAssignment, deleteAssignment,
    createClassChangeRequest, createSpecialtyChangeRequest,
    reload: fetchAll,
  }), [state, secretaryScope, setGlobalSearch, addSection, updateSection, deleteSection, addStudent, updateStudent, deleteStudent, addStaff, updateStaff, toggleStaffActive, deleteStaff, findTeacherByPhone, findParentByPhone, addAssignment, deleteAssignment, createClassChangeRequest, createSpecialtyChangeRequest]);

  return <SecretaryContext.Provider value={value}>{children}</SecretaryContext.Provider>;
}

export function useSecretary() {
  const ctx = useContext(SecretaryContext);
  if (!ctx) throw new Error('useSecretary must be used within SecretaryProvider');
  return ctx;
}
