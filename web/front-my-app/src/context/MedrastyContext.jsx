import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { STORAGE_KEY } from '../store/storageKeys';
import { getSeedState } from '../store/seedData';
import { defaultInstitutionImage } from '../utils/institutionImages';
import { nextId } from '../utils/ids';

const MedrastyContext = createContext(null);

const normalizeState = (s) => ({
  ...s,
  institutions: (s.institutions || []).map((i) => ({
    ...i,
    image: i.image || defaultInstitutionImage(i.type),
  })),
});

const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeState({ ...getSeedState(), ...JSON.parse(raw) });
  } catch (_) { /* ignore */ }
  return normalizeState(getSeedState());
};

export function MedrastyProvider({ children }) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    const { globalSearch, ...persist } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persist));
  }, [state]);

  const setGlobalSearch = useCallback((q) => {
    setState((s) => ({ ...s, globalSearch: q }));
  }, []);

  const setOnboardingUniversityId = useCallback((id) => {
    setState((s) => ({ ...s, onboardingUniversityId: id }));
  }, []);

  const clearOnboarding = useCallback(() => {
    setState((s) => ({ ...s, onboardingUniversityId: null }));
  }, []);

  const addInstitution = useCallback((inst, director) => {
    const now = new Date().toISOString();
    let created = null;
    setState((s) => {
      created = {
        id: nextId(s.institutions),
        name: inst.name.trim(),
        code: inst.code.toUpperCase().trim(),
        type: inst.type,
        address: inst.address?.trim() || '',
        phone: inst.phone?.trim() || '',
        logo: inst.logo || '🏢',
        image: inst.image || defaultInstitutionImage(inst.type),
        director_name: director.name.trim(),
        director_phone: director.phone.trim(),
        director_password: director.password,
        is_active: inst.is_active !== false,
        created_at: now,
        updated_at: now,
      };
      return {
        ...s,
        institutions: [...s.institutions, created],
        onboardingUniversityId:
          created.type === 'university' ? created.id : s.onboardingUniversityId,
      };
    });
    return created;
  }, []);

  const updateInstitution = useCallback((id, patch) => {
    setState((s) => ({
      ...s,
      institutions: s.institutions.map((i) =>
        i.id === id ? { ...i, ...patch, updated_at: new Date().toISOString() } : i
      ),
    }));
  }, []);

  const deleteInstitution = useCallback((id) => {
    setState((s) => ({
      ...s,
      institutions: s.institutions.filter((i) => i.id !== id),
      departments: s.departments.filter((d) => d.institution_id !== id),
      modules: s.modules.filter((m) => m.institution_id !== id),
    }));
  }, []);

  const toggleInstitutionActive = useCallback((id) => {
    setState((s) => ({
      ...s,
      institutions: s.institutions.map((i) =>
        i.id === id ? { ...i, is_active: !i.is_active, updated_at: new Date().toISOString() } : i
      ),
    }));
  }, []);

  const addCycle = useCallback((data) => {
    const item = { id: nextId(state.cycles), ...data, order: Number(data.order) || 1 };
    setState((s) => ({ ...s, cycles: [...s.cycles, item] }));
    return item;
  }, [state.cycles]);

  const updateCycle = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      cycles: s.cycles.map((c) => (c.id === id ? { ...c, ...data, order: Number(data.order) || c.order } : c)),
    }));
  }, []);

  const deleteCycle = useCallback((id) => {
    setState((s) => ({
      ...s,
      cycles: s.cycles.filter((c) => c.id !== id),
      levels: s.levels.filter((l) => l.cycle_id !== id),
    }));
  }, []);

  const addLevel = useCallback((data) => {
    const item = {
      id: nextId(state.levels),
      cycle_id: Number(data.cycle_id),
      name: data.name.trim(),
      order: Number(data.order) || 1,
    };
    setState((s) => ({ ...s, levels: [...s.levels, item] }));
    return item;
  }, [state.levels]);

  const updateLevel = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      levels: s.levels.map((l) =>
        l.id === id
          ? {
              ...l,
              cycle_id: Number(data.cycle_id),
              name: data.name.trim(),
              order: Number(data.order) || l.order,
            }
          : l
      ),
    }));
  }, []);

  const deleteLevel = useCallback((id) => {
    setState((s) => ({
      ...s,
      levels: s.levels.filter((l) => l.id !== id),
      periods: s.periods.filter((p) => p.level_id !== id),
      subjects: s.subjects.filter((sub) => sub.level_id !== id && sub.module_id == null),
    }));
  }, []);

  const addPeriod = useCallback((data) => {
    const item = {
      id: nextId(state.periods),
      level_id: Number(data.level_id),
      name: data.name.trim(),
      type: data.type,
      order: Number(data.order) || 1,
    };
    setState((s) => ({ ...s, periods: [...s.periods, item] }));
    return item;
  }, [state.periods]);

  const updatePeriod = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      periods: s.periods.map((p) =>
        p.id === id
          ? {
              ...p,
              level_id: Number(data.level_id),
              name: data.name.trim(),
              type: data.type,
              order: Number(data.order) || p.order,
            }
          : p
      ),
    }));
  }, []);

  const deletePeriod = useCallback((id) => {
    setState((s) => ({
      ...s,
      periods: s.periods.filter((p) => p.id !== id),
      modules: s.modules.filter((m) => m.period_id !== id),
    }));
  }, []);

  const addDepartment = useCallback((data) => {
    const item = {
      id: nextId(state.departments),
      institution_id: Number(data.institution_id),
      name: data.name.trim(),
      code: data.code.toUpperCase().trim(),
    };
    setState((s) => ({ ...s, departments: [...s.departments, item] }));
    return item;
  }, [state.departments]);

  const updateDepartment = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      departments: s.departments.map((d) =>
        d.id === id
          ? { ...d, name: data.name.trim(), code: data.code.toUpperCase().trim() }
          : d
      ),
    }));
  }, []);

  const deleteDepartment = useCallback((id) => {
    setState((s) => ({
      ...s,
      departments: s.departments.filter((d) => d.id !== id),
      specialities: s.specialities.filter((sp) => sp.department_id !== id),
    }));
  }, []);

  const addSpeciality = useCallback((data) => {
    const item = {
      id: nextId(state.specialities),
      department_id: Number(data.department_id),
      name: data.name.trim(),
      code: data.code.toUpperCase().trim(),
    };
    setState((s) => ({ ...s, specialities: [...s.specialities, item] }));
    return item;
  }, [state.specialities]);

  const updateSpeciality = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      specialities: s.specialities.map((sp) =>
        sp.id === id
          ? { ...sp, name: data.name.trim(), code: data.code.toUpperCase().trim() }
          : sp
      ),
    }));
  }, []);

  const deleteSpeciality = useCallback((id) => {
    setState((s) => ({
      ...s,
      specialities: s.specialities.filter((sp) => sp.id !== id),
      modules: s.modules.filter((m) => m.speciality_id !== id),
    }));
  }, []);

  const addModule = useCallback((data) => {
    const item = {
      id: nextId(state.modules),
      institution_id: Number(data.institution_id),
      department_id: Number(data.department_id),
      speciality_id: Number(data.speciality_id),
      level_id: Number(data.level_id),
      period_id: Number(data.period_id),
      name: data.name.trim(),
      code: data.code.toUpperCase().trim(),
    };
    setState((s) => ({ ...s, modules: [...s.modules, item] }));
    return item;
  }, [state.modules]);

  const updateModule = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      modules: s.modules.map((m) =>
        m.id === id
          ? {
              ...m,
              department_id: Number(data.department_id),
              speciality_id: Number(data.speciality_id),
              level_id: Number(data.level_id),
              period_id: Number(data.period_id),
              name: data.name.trim(),
              code: data.code.toUpperCase().trim(),
            }
          : m
      ),
    }));
  }, []);

  const deleteModule = useCallback((id) => {
    setState((s) => ({
      ...s,
      modules: s.modules.filter((m) => m.id !== id),
      subjects: s.subjects.filter((sub) => sub.module_id !== id),
    }));
  }, []);

  const addSubject = useCallback((data) => {
    const item = {
      id: nextId(state.subjects),
      module_id: data.module_id != null ? Number(data.module_id) : null,
      level_id: Number(data.level_id),
      period_id: data.period_id != null ? Number(data.period_id) : null,
      name: data.name.trim(),
      coefficient: Number(data.coefficient) || 1,
    };
    setState((s) => ({ ...s, subjects: [...s.subjects, item] }));
    return item;
  }, [state.subjects]);

  const updateSubject = useCallback((id, data) => {
    setState((s) => ({
      ...s,
      subjects: s.subjects.map((sub) =>
        sub.id === id
          ? {
              ...sub,
              module_id: data.module_id != null ? Number(data.module_id) : null,
              level_id: Number(data.level_id),
              period_id: data.period_id != null ? Number(data.period_id) : null,
              name: data.name.trim(),
              coefficient: Number(data.coefficient) || sub.coefficient,
            }
          : sub
      ),
    }));
  }, []);

  const deleteSubject = useCallback((id) => {
    setState((s) => ({ ...s, subjects: s.subjects.filter((sub) => sub.id !== id) }));
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      setGlobalSearch,
      setOnboardingUniversityId,
      clearOnboarding,
      addInstitution,
      updateInstitution,
      deleteInstitution,
      toggleInstitutionActive,
      addCycle,
      updateCycle,
      deleteCycle,
      addLevel,
      updateLevel,
      deleteLevel,
      addPeriod,
      updatePeriod,
      deletePeriod,
      addDepartment,
      updateDepartment,
      deleteDepartment,
      addSpeciality,
      updateSpeciality,
      deleteSpeciality,
      addModule,
      updateModule,
      deleteModule,
      addSubject,
      updateSubject,
      deleteSubject,
    }),
    [
      state,
      setGlobalSearch,
      setOnboardingUniversityId,
      clearOnboarding,
      addInstitution,
      updateInstitution,
      deleteInstitution,
      toggleInstitutionActive,
      addCycle,
      updateCycle,
      deleteCycle,
      addLevel,
      updateLevel,
      deleteLevel,
      addPeriod,
      updatePeriod,
      deletePeriod,
      addDepartment,
      updateDepartment,
      deleteDepartment,
      addSpeciality,
      updateSpeciality,
      deleteSpeciality,
      addModule,
      updateModule,
      deleteModule,
      addSubject,
      updateSubject,
      deleteSubject,
    ]
  );

  return (
    <MedrastyContext.Provider value={value}>{children}</MedrastyContext.Provider>
  );
}

export const useMedrasty = () => {
  const ctx = useContext(MedrastyContext);
  if (!ctx) throw new Error('useMedrasty must be used within MedrastyProvider');
  return ctx;
};
