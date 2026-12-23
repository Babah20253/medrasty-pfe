import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost, apiPatch, apiDelete, getStoredRole } from '../utils/api';
import { paginated, normalizeSchool } from '../utils/normalize';
import { tr } from '../i18n/tr';

const SUPERADMIN_ROLES = ['superadmin', 'manager', 'director'];

const MedrastyContext = createContext(null);

const emptyState = {
  institutions: [],
  statistics: null,
  cycles: [],
  levels: [],
  periods: [],
  departments: [],
  specialities: [],
  modules: [],
  subjects: [],
  globalSearch: '',
  onboardingUniversityId: null,
  loading: true,
  error: null,
};

export function MedrastyProvider({ children }) {
  const [state, setState] = useState(emptyState);

  const set = (patch) => setState((s) => ({ ...s, ...patch }));

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    if (!SUPERADMIN_ROLES.includes(getStoredRole())) {
      set({ loading: false });
      return;
    }
    set({ loading: true, error: null });
    try {
      const [schools, stats, cyclesData, levelsData, periodsData, deptsData, specsData, modsData, subsData] = await Promise.all([
        apiGet('/api/schools/'),
        apiGet('/api/schools/statistics/').catch(() => null),
        apiGet('/api/academics/study-cycles/').catch(() => null),
        apiGet('/api/academics/cycle-levels/').catch(() => null),
        apiGet('/api/academics/level-periods/').catch(() => null),
        apiGet('/api/academics/university-departments/').catch(() => null),
        apiGet('/api/academics/department-specialties/').catch(() => null),
        apiGet('/api/academics/academic-modules/').catch(() => null),
        apiGet('/api/academics/structured-subjects/').catch(() => null),
      ]);
      set({
        institutions: paginated(schools).map((s) => {
          const norm = normalizeSchool(s);
          if (!s.logo) {
            const stored = localStorage.getItem(`inst_logo_${s.id}`);
            if (stored) { norm.logo = stored; norm.image = stored; }
          }
          if (!norm.director_name) {
            try {
              const dir = JSON.parse(localStorage.getItem(`inst_dir_${s.id}`) || 'null');
              if (dir?.name) { norm.director_name = dir.name; norm.director_phone = dir.phone || ''; }
            } catch {}
          }
          return norm;
        }),
        statistics: stats,
        cycles: cyclesData
          ? paginated(cyclesData).map((c) => ({ id: c.id, name: c.name, institution_type: c.institution_type || 'school', order: c.order || 1 }))
          : [],
        levels: levelsData
          ? paginated(levelsData).map((l) => ({ id: l.id, cycle_id: l.cycle, name: l.name, order: l.order || 1 }))
          : [],
        periods: periodsData
          ? paginated(periodsData).map((p) => ({ id: p.id, level_id: p.level, name: p.name, type: p.period_type, order: p.order || 1 }))
          : [],
        departments: deptsData
          ? paginated(deptsData).map((d) => ({ id: d.id, institution_id: d.university ?? null, name: d.name, code: d.code || '' }))
          : [],
        specialities: specsData
          ? paginated(specsData).map((sp) => ({ id: sp.id, department_id: sp.department, name: sp.name, code: sp.code || '' }))
          : [],
        modules: modsData
          ? paginated(modsData).map((m) => {
              // L'API retourne seulement specialty, level, period, name
              // On dérive institution_id et department_id depuis specsData/deptsData
              const spec = specsData ? paginated(specsData).find((s) => s.id === m.specialty) : null;
              const dept = deptsData ? paginated(deptsData).find((d) => d.id === spec?.department) : null;
              return {
                id: m.id,
                institution_id: dept ? (dept.university ?? null) : null,
                department_id: spec ? (spec.department ?? null) : null,
                speciality_id: m.specialty,
                level_id: m.level,
                period_id: m.period,
                name: m.name,
                code: '',
              };
            })
          : [],
        subjects: subsData
          ? paginated(subsData).map((s) => ({
              id: s.id,
              mode: s.mode,
              cycle_id: s.cycle ?? null,
              level_id: s.level ?? null,
              period_id: s.period ?? null,
              university_id: s.university ?? null,
              department_id: s.department ?? null,
              specialty_id: s.specialty ?? null,
              module_id: s.module ?? null,
              name: s.name,
              coefficient: s.coefficient || 1,
            }))
          : [],
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: err?.message || tr('ui.errors.load') });
    }
  };

  const setGlobalSearch = useCallback((q) => set({ globalSearch: q }), []);
  const setOnboardingUniversityId = useCallback((id) => set({ onboardingUniversityId: id }), []);
  const clearOnboarding = useCallback(() => set({ onboardingUniversityId: null }), []);

  const addInstitution = useCallback(async (inst, director) => {
    const body = {
      name: inst.name.trim(),
      code: inst.code.toUpperCase().trim(),
      address: inst.address?.trim() || '',
      phone: inst.phone?.trim() || '',
      school_type: inst.type || inst.school_type || 'school',
      director_name: director.name.trim(),
      director_phone: director.phone.trim(),
      director_password: director.password,
    };
    const created = await apiPost('/api/schools/', body);
    localStorage.setItem(`inst_dir_${created.id}`, JSON.stringify({ name: director.name.trim(), phone: director.phone.trim() }));
    if (inst.logo) localStorage.setItem(`inst_logo_${created.id}`, inst.logo);
    const norm = normalizeSchool(created);
    norm.director_name = created.director?.full_name || director.name.trim();
    norm.director_phone = created.director?.phone || director.phone.trim();
    if (inst.logo) { norm.logo = inst.logo; norm.image = inst.logo; }
    setState((s) => ({ ...s, institutions: [...s.institutions, norm] }));
    return norm;
  }, []);

  const updateInstitution = useCallback(async (id, patch) => {
    const patchBody = {};

    /* Champs texte envoyés en JSON */
    ['name', 'code', 'address', 'phone'].forEach((k) => {
      if (patch[k] !== undefined) patchBody[k] = patch[k];
    });

    /* Logo — jamais dans le body JSON (ImageField attend multipart/form-data) */
    if (patch.logo && patch.logo.startsWith('data:')) {
      localStorage.setItem(`inst_logo_${id}`, patch.logo);
    }

    const updated = await apiPatch(`/api/schools/${id}/`, patchBody);

    /* Directeur — endpoint séparé PATCH /api/accounts/users/{director_id}/profile/ */
    if (patch.director_id && (patch.director_name !== undefined || patch.director_phone !== undefined)) {
      const dirBody = {};
      if (patch.director_name !== undefined) dirBody.full_name = patch.director_name;
      if (patch.director_phone !== undefined) dirBody.phone = patch.director_phone;
      await apiPatch(`/api/accounts/users/${patch.director_id}/profile/`, dirBody).catch(() => {});
      /* Mise à jour localStorage */
      let existing = {};
      try { existing = JSON.parse(localStorage.getItem(`inst_dir_${id}`) || '{}'); } catch {}
      localStorage.setItem(`inst_dir_${id}`, JSON.stringify({
        ...existing,
        ...(patch.director_name !== undefined ? { name: patch.director_name } : {}),
        ...(patch.director_phone !== undefined ? { phone: patch.director_phone } : {}),
      }));
    }
    const norm = normalizeSchool(updated);
    if (!norm.director_name) {
      try {
        const dir = JSON.parse(localStorage.getItem(`inst_dir_${id}`) || 'null');
        if (dir?.name) { norm.director_name = dir.name; norm.director_phone = dir.phone || ''; }
      } catch {}
    }
    if (!updated.logo) {
      const storedLogo = localStorage.getItem(`inst_logo_${id}`);
      if (storedLogo) { norm.logo = storedLogo; norm.image = storedLogo; }
    }
    setState((s) => ({
      ...s,
      institutions: s.institutions.map((i) => (i.id === id ? norm : i)),
    }));
  }, []);

  const deleteInstitution = useCallback(async (id) => {
    await apiDelete(`/api/schools/${id}/`);
    setState((s) => ({ ...s, institutions: s.institutions.filter((i) => i.id !== id) }));
  }, []);

  const toggleInstitutionActive = useCallback(async (id) => {
    const inst = state.institutions.find((i) => i.id === id);
    if (!inst) return;
    const url = inst.is_active ? `/api/schools/${id}/deactivate/` : `/api/schools/${id}/activate/`;
    await apiPost(url, {});
    setState((s) => ({
      ...s,
      institutions: s.institutions.map((i) =>
        i.id === id ? { ...i, is_active: !i.is_active } : i
      ),
    }));
  }, [state.institutions]);

  // Stubs pour les cycles/niveaux/périodes (gérés par le Director)
  const addCycle = useCallback(async (data) => {
    const created = await apiPost('/api/academics/study-cycles/', { name: data.name, institution_type: data.institution_type || 'school', order: Number(data.order) || 1 });
    const item = { id: created.id, name: created.name, institution_type: created.institution_type || data.institution_type || 'school', order: created.order || Number(data.order) || 1 };
    setState((s) => ({ ...s, cycles: [...s.cycles, item] }));
    return item;
  }, []);

  const updateCycle = useCallback(async (id, data) => {
    await apiPatch(`/api/academics/study-cycles/${id}/`, {
      name: data.name,
      institution_type: data.institution_type,
      order: Number(data.order) || 1,
    });
    setState((s) => ({ ...s, cycles: s.cycles.map((c) => (c.id === id ? { ...c, ...data } : c)) }));
  }, []);

  const getImpact = useCallback(async (resource, id) => {
    return await apiGet(`/api/academics/${resource}/${id}/impact/`);
  }, []);

  const deleteCycle = useCallback(async (id, force = false) => {
    await apiDelete(`/api/academics/study-cycles/${id}/${force ? '?force=true' : ''}`);
    setState((s) => {
      const levelIds = new Set(s.levels.filter((l) => l.cycle_id === id).map((l) => l.id));
      return {
        ...s,
        cycles:  s.cycles.filter((c) => c.id !== id),
        levels:  s.levels.filter((l) => l.cycle_id !== id),
        periods: s.periods.filter((p) => !levelIds.has(p.level_id)),
      };
    });
  }, []);

  const addLevel = useCallback(async (data) => {
    const created = await apiPost('/api/academics/cycle-levels/', { cycle: data.cycle_id, name: data.name, order: Number(data.order) || 1 });
    const item = { id: created.id, cycle_id: created.cycle, name: created.name, order: created.order };
    setState((s) => ({ ...s, levels: [...s.levels, item] }));
    return item;
  }, []);

  const updateLevel = useCallback(async (id, data) => {
    await apiPatch(`/api/academics/cycle-levels/${id}/`, data);
    setState((s) => ({ ...s, levels: s.levels.map((l) => (l.id === id ? { ...l, ...data } : l)) }));
  }, []);

  const deleteLevel = useCallback(async (id, force = false) => {
    await apiDelete(`/api/academics/cycle-levels/${id}/${force ? '?force=true' : ''}`);
    setState((s) => ({
      ...s,
      levels:  s.levels.filter((l) => l.id !== id),
      periods: s.periods.filter((p) => p.level_id !== id),
    }));
  }, []);

  const addPeriod = useCallback(async (data) => {
    const created = await apiPost('/api/academics/level-periods/', { level: data.level_id, name: data.name, period_type: data.type, order: Number(data.order) || 1 });
    const item = { id: created.id, level_id: created.level, name: created.name, type: created.period_type, order: created.order };
    setState((s) => ({ ...s, periods: [...s.periods, item] }));
    return item;
  }, []);

  const updatePeriod = useCallback(async (id, data) => {
    await apiPatch(`/api/academics/level-periods/${id}/`, data);
    setState((s) => ({ ...s, periods: s.periods.map((p) => (p.id === id ? { ...p, ...data } : p)) }));
  }, []);

  const deletePeriod = useCallback(async (id, force = false) => {
    await apiDelete(`/api/academics/level-periods/${id}/${force ? '?force=true' : ''}`);
    setState((s) => ({ ...s, periods: s.periods.filter((p) => p.id !== id) }));
  }, []);

  const addDepartment = useCallback(async (data) => {
    const body = { name: data.name };
    if (data.institution_id) body.university = Number(data.institution_id);
    const created = await apiPost('/api/academics/university-departments/', body);
    const item = { id: created.id, institution_id: created.university ?? Number(data.institution_id) ?? null, name: created.name, code: data.code || '' };
    setState((s) => ({ ...s, departments: [...s.departments, item] }));
    return item;
  }, []);

  const updateDepartment = useCallback(async (id, data) => {
    await apiPatch(`/api/academics/university-departments/${id}/`, data);
    setState((s) => ({ ...s, departments: s.departments.map((d) => (d.id === id ? { ...d, ...data } : d)) }));
  }, []);

  const deleteDepartment = useCallback(async (id, force = false) => {
    await apiDelete(`/api/academics/university-departments/${id}/${force ? '?force=true' : ''}`);
    setState((s) => ({
      ...s,
      departments: s.departments.filter((d) => d.id !== id),
      specialities: s.specialities.filter((sp) => sp.department_id !== id),
    }));
  }, []);

  const addSpeciality = useCallback(async (data) => {
    const created = await apiPost('/api/academics/department-specialties/', { department: data.department_id, name: data.name });
    const item = { id: created.id, department_id: created.department, name: created.name, code: data.code || '' };
    setState((s) => ({ ...s, specialities: [...s.specialities, item] }));
    return item;
  }, []);

  const updateSpeciality = useCallback(async (id, data) => {
    await apiPatch(`/api/academics/department-specialties/${id}/`, data);
    setState((s) => ({ ...s, specialities: s.specialities.map((sp) => (sp.id === id ? { ...sp, ...data } : sp)) }));
  }, []);

  const deleteSpeciality = useCallback(async (id, force = false) => {
    await apiDelete(`/api/academics/department-specialties/${id}/${force ? '?force=true' : ''}`);
    setState((s) => ({ ...s, specialities: s.specialities.filter((sp) => sp.id !== id) }));
  }, []);

  const addModule = useCallback(async (data) => {
    const created = await apiPost('/api/academics/academic-modules/', {
      specialty: Number(data.speciality_id),
      level: Number(data.level_id),
      period: Number(data.period_id),
      name: data.name,
    });
    const item = {
      id: created.id,
      institution_id: Number(data.institution_id) || null,
      department_id: Number(data.department_id) || null,
      speciality_id: created.specialty ?? Number(data.speciality_id) ?? null,
      level_id: created.level ?? Number(data.level_id) ?? null,
      period_id: created.period ?? Number(data.period_id) ?? null,
      name: created.name,
      code: data.code || '',
    };
    setState((s) => ({ ...s, modules: [...s.modules, item] }));
    return item;
  }, []);

  const updateModule = useCallback(async (id, data) => {
    await apiPatch(`/api/academics/academic-modules/${id}/`, data);
    setState((s) => ({ ...s, modules: s.modules.map((m) => (m.id === id ? { ...m, ...data } : m)) }));
  }, []);

  const deleteModule = useCallback(async (id) => {
    await apiDelete(`/api/academics/academic-modules/${id}/`);
    setState((s) => ({ ...s, modules: s.modules.filter((m) => m.id !== id) }));
  }, []);

  const addSubject = useCallback(async (data) => {
    const body = {
      mode: data.mode,
      cycle: data.cycle_id ? Number(data.cycle_id) : undefined,
      level: Number(data.level_id),
      name: data.name,
      coefficient: Number(data.coefficient) || 1,
      is_active: true,
    };
    if (data.mode === 'university') {
      body.university = Number(data.university_id);
      body.department = Number(data.department_id);
      body.specialty  = Number(data.specialty_id);
      body.module     = Number(data.module_id);
      body.period     = Number(data.period_id);
    }
    const created = await apiPost('/api/academics/structured-subjects/', body);
    const item = {
      id: created.id,
      mode: created.mode,
      cycle_id: created.cycle ?? null,
      level_id: created.level ?? null,
      period_id: created.period ?? null,
      university_id: created.university ?? null,
      department_id: created.department ?? null,
      specialty_id: created.specialty ?? null,
      module_id: created.module ?? null,
      name: created.name,
      coefficient: created.coefficient || 1,
    };
    setState((s) => ({ ...s, subjects: [...s.subjects, item] }));
    return item;
  }, []);

  const updateSubject = useCallback(async (id, data) => {
    await apiPatch(`/api/academics/structured-subjects/${id}/`, { name: data.name, coefficient: Number(data.coefficient) || 1 });
    setState((s) => ({ ...s, subjects: s.subjects.map((sub) => (sub.id === id ? { ...sub, name: data.name, coefficient: data.coefficient } : sub)) }));
  }, []);

  const deleteSubject = useCallback(async (id) => {
    await apiDelete(`/api/academics/structured-subjects/${id}/`);
    setState((s) => ({ ...s, subjects: s.subjects.filter((sub) => sub.id !== id) }));
  }, []);

  const value = useMemo(() => ({
    ...state,
    setGlobalSearch, setOnboardingUniversityId, clearOnboarding,
    addInstitution, updateInstitution, deleteInstitution, toggleInstitutionActive,
    getImpact,
    addCycle, updateCycle, deleteCycle,
    addLevel, updateLevel, deleteLevel,
    addPeriod, updatePeriod, deletePeriod,
    addDepartment, updateDepartment, deleteDepartment,
    addSpeciality, updateSpeciality, deleteSpeciality,
    addModule, updateModule, deleteModule,
    addSubject, updateSubject, deleteSubject,
    reload: fetchAll,
  }), [state, setGlobalSearch, setOnboardingUniversityId, clearOnboarding, getImpact, addInstitution, updateInstitution, deleteInstitution, toggleInstitutionActive, addCycle, updateCycle, deleteCycle, addLevel, updateLevel, deleteLevel, addPeriod, updatePeriod, deletePeriod, addDepartment, updateDepartment, deleteDepartment, addSpeciality, updateSpeciality, deleteSpeciality, addModule, updateModule, deleteModule, addSubject, updateSubject, deleteSubject]);

  return <MedrastyContext.Provider value={value}>{children}</MedrastyContext.Provider>;
}

export const useMedrasty = () => {
  const ctx = useContext(MedrastyContext);
  if (!ctx) throw new Error('useMedrasty must be used within MedrastyProvider');
  return ctx;
};
