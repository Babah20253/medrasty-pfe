import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet } from '../../utils/api';
import GlassCard from '../../components/GlassCard';

const CYCLE_KEYWORDS = {
  primary:     ['primaire', 'primary', 'fondamental'],
  college:     ['collège', 'college', 'moyen'],
  high_school: ['lycée', 'lycee', 'secondaire', 'high'],
};

function findCycleId(cycles, schoolCycle) {
  if (!schoolCycle || !cycles.length) return '';
  const keywords = CYCLE_KEYWORDS[schoolCycle] || [schoolCycle];
  const found = cycles.find((c) =>
    keywords.some((kw) => (c.name || '').toLowerCase().includes(kw))
  );
  return found?.id ? String(found.id) : '';
}

export default function SecretaryClassesCreatePage() {
  const { addSection, formOptions, school, academicYear, secretaryScope } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isUniversity = school?.type === 'university';
  const isSpecialized = secretaryScope && !secretaryScope.is_general;

  const [form, setForm] = useState({
    cycle: '', level_id: '',       /* école */
    department: '', specialty: '', /* université */
    name: '', capacity: '',
  });
  const [saving, setSaving] = useState(false);
  const set = (f, v) => setForm((p) => ({ ...p, [f]: v }));

  /* ——— Pré-remplir les champs de périmètre si secrétaire spécialisé ——— */
  useEffect(() => {
    if (!isSpecialized) return;
    if (!isUniversity && secretaryScope.school_cycle && formOptions.cycles?.length) {
      const cycleId = findCycleId(formOptions.cycles, secretaryScope.school_cycle);
      if (cycleId) setForm((p) => ({ ...p, cycle: cycleId, level_id: '' }));
    }
    if (isUniversity) {
      setForm((p) => ({
        ...p,
        department: secretaryScope.department_id ? String(secretaryScope.department_id) : p.department,
        specialty:  secretaryScope.specialty_id  ? String(secretaryScope.specialty_id)  : p.specialty,
      }));
    }
  }, [isSpecialized, isUniversity, formOptions.cycles, secretaryScope]);

  /* ——— École : niveaux chargés dynamiquement via cascade ——— */
  const [schoolLevels, setSchoolLevels] = useState([]);
  useEffect(() => {
    if (isUniversity || !form.cycle) { setSchoolLevels([]); return; }
    apiGet(`/api/academics/classes/form-options/?cycle_id=${form.cycle}`)
      .then((data) => setSchoolLevels(data?.cycle_levels || []))
      .catch(() => {});
  }, [form.cycle, isUniversity]);

  /* ——— Université : cycle_levels filtrés par cycle ID ——— */
  const filteredCycleLevels = useMemo(() => {
    const cl = formOptions.cycleLevels || [];
    if (!form.cycle) return cl;
    return cl.filter((l) => String(l.cycle) === String(form.cycle));
  }, [formOptions.cycleLevels, form.cycle]);

  /* ——— Université : spécialités filtrées par département + périmètre ——— */
  const filteredSpecialties = useMemo(() => {
    let specs = formOptions.specialties || [];
    if (isSpecialized && secretaryScope.specialty_id)
      specs = specs.filter((s) => String(s.id) === String(secretaryScope.specialty_id));
    else if (form.department)
      specs = specs.filter((s) => String(s.department) === String(form.department));
    return specs;
  }, [formOptions.specialties, form.department, isSpecialized, secretaryScope]);

  /* ——— Départements filtrés par périmètre ——— */
  const filteredDepartments = useMemo(() => {
    if (isSpecialized && secretaryScope.department_id)
      return (formOptions.departments || []).filter((d) => String(d.id) === String(secretaryScope.department_id));
    return formOptions.departments || [];
  }, [formOptions.departments, isSpecialized, secretaryScope]);

  /* ——— Cycles filtrés par périmètre (école) ——— */
  const filteredCycles = useMemo(() => {
    const cycles = formOptions.cycles || [];
    if (isSpecialized && !isUniversity && secretaryScope.school_cycle) {
      const cycleId = findCycleId(cycles, secretaryScope.school_cycle);
      if (cycleId) return cycles.filter((c) => String(c.id) === cycleId);
    }
    return cycles;
  }, [formOptions.cycles, isSpecialized, isUniversity, secretaryScope]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { addToast(t('secretary.classesCreatePage.nameRequired'), 'error'); return; }
    if (!form.level_id) { addToast(t('secretary.classesCreatePage.levelRequired'), 'error'); return; }
    setSaving(true);
    try {
      await addSection({ ...form, academic_year: academicYear?.id });
      addToast(t('secretary.classesCreatePage.created'));
      navigate('/secretary/classes');
    } catch (err) {
      addToast(err?.message || t('secretary.classesCreatePage.createError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const chooseOpt = t('secretary.classesCreatePage.chooseOption');
  const scopeLocked = (field) => isSpecialized && !!form[field];

  return (
    <div className="page">
      <header className="page-header">
        <div><h1>{t('secretary.classesCreatePage.title')}</h1></div>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/classes')}><span className="dir-flip">←</span> {t('common.back')}</button>
      </header>

      {isSpecialized && (
        <div style={{ marginBottom: '1rem', padding: '0.6rem 1rem', background: 'rgba(70,95,255,0.08)', border: '1px solid rgba(70,95,255,0.2)', borderRadius: '0.5rem', fontSize: '0.85rem', color: '#465fff' }}>
          Périmètre : <strong>{secretaryScope.scope_display}</strong>
        </div>
      )}

      <GlassCard style={{ maxWidth: 560 }}>
        <form className="form-grid" onSubmit={handleSubmit}>

          {/* ——— Université : département + spécialité + cycle + niveau ——— */}
          {isUniversity && (
            <>
              <label className="field">
                <span>{t('secretary.classesCreatePage.department')}</span>
                <select
                  value={form.department}
                  onChange={(e) => { set('department', e.target.value); set('specialty', ''); }}
                  disabled={scopeLocked('department')}
                >
                  <option value="">{chooseOpt}</option>
                  {filteredDepartments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.classesCreatePage.specialty')}</span>
                <select
                  value={form.specialty}
                  onChange={(e) => set('specialty', e.target.value)}
                  disabled={scopeLocked('specialty')}
                >
                  <option value="">{chooseOpt}</option>
                  {filteredSpecialties.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.classesCreatePage.cycle')}</span>
                <select value={form.cycle} onChange={(e) => { set('cycle', e.target.value); set('level_id', ''); }}>
                  <option value="">{chooseOpt}</option>
                  {(formOptions.cycles || []).map((c) =>
                    typeof c === 'object'
                      ? <option key={c.id} value={c.id}>{c.name}</option>
                      : <option key={c} value={c}>{c}</option>
                  )}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.classesCreatePage.level')}</span>
                <select value={form.level_id} onChange={(e) => set('level_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {filteredCycleLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
            </>
          )}

          {/* ——— École : cycle (ID) + niveau (cascade) ——— */}
          {!isUniversity && (
            <>
              <label className="field">
                <span>{t('secretary.classesCreatePage.cycle')}</span>
                <select
                  value={form.cycle}
                  onChange={(e) => { set('cycle', e.target.value); set('level_id', ''); }}
                  disabled={scopeLocked('cycle')}
                >
                  <option value="">{chooseOpt}</option>
                  {filteredCycles.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.classesCreatePage.level')}</span>
                <select value={form.level_id} onChange={(e) => set('level_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {schoolLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
            </>
          )}

          <label className="field">
            <span>{t('secretary.classesCreatePage.className')}</span>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('secretary.classesCreatePage.classNamePlaceholder')} autoFocus />
          </label>

          <label className="field">
            <span>{t('secretary.classesCreatePage.capacity')}</span>
            <input type="number" min="1" value={form.capacity} onChange={(e) => set('capacity', e.target.value)} placeholder={t('secretary.classesCreatePage.capacityPlaceholder')} />
          </label>

          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('secretary.classesCreatePage.creating') : t('secretary.classesCreatePage.createBtn')}</button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/classes')} disabled={saving}>{t('common.cancel')}</button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
