import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import { WizardHeader, WizardActions, FormSection } from '../../components/WizardShell';
import GlassCard from '../../components/GlassCard';
import { EditIconButton } from '../../components/actions/RowActionButtons';

const emptyForm = {
  department_id: '',
  speciality_id: '',
  cycle_id: '',
  level_id: '',
  period_id: '',
  name: '',
  code: '',
};

export default function ModulesFlow() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const {
    onboardingUniversityId,
    institutions,
    departments,
    specialities,
    cycles,
    levels,
    periods,
    modules,
    addModule,
    updateModule,
  } = useMedrasty();
  const { addToast } = useToast();
  const [phase, setPhase] = useState('add');
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const univId = onboardingUniversityId;
  const univ = institutions.find((i) => i.id === univId);
  const depts = departments.filter((d) => d.institution_id === univId || d.institution_id === Number(univId));
  const univModules = modules.filter((m) => m.institution_id === univId || m.institution_id === Number(univId));

  const specs = useMemo(
    () => specialities.filter((s) => s.department_id === Number(form.department_id)),
    [specialities, form.department_id]
  );
  const univCycles = cycles.filter((c) => c.institution_type === 'university');
  const filteredLevels = useMemo(
    () => levels.filter((l) => l.cycle_id === Number(form.cycle_id)),
    [levels, form.cycle_id]
  );
  const filteredPeriods = useMemo(
    () => periods.filter((p) => p.level_id === Number(form.level_id)),
    [periods, form.level_id]
  );

  const save = async () => {
    const { department_id, speciality_id, level_id, period_id, name } = form;
    if (!department_id || !speciality_id || !level_id || !period_id || !name.trim()) {
      addToast(t('onboarding.requiredFields'));
      return;
    }
    setSaving(true);
    const payload = {
      institution_id: Number(univId) || univId,
      department_id,
      speciality_id,
      level_id,
      period_id,
      name,
      code: form.code,
    };
    try {
      if (editId) {
        await updateModule(editId, payload);
        addToast(t('onboarding.moduleUpdated'));
        setEditId(null);
      } else {
        await addModule(payload);
        addToast(t('onboarding.moduleAdded'));
      }
      setForm(emptyForm);
    } catch (err) {
      addToast(err.message || t('onboarding.saveError'));
    } finally {
      setSaving(false);
    }
  };

  if (!univId) {
    return (
      <div className="page">
        <p>{t('onboarding.univConfig')}</p>
      </div>
    );
  }

  return (
    <div className="page">
      <WizardHeader
        title={t('onboarding.modulesTitle')}
        subtitle={univ?.name}
        phase={phase === 'add' ? t('onboarding.modulePhaseAdd') : t('onboarding.phaseList')}
      />

      {phase === 'add' && (
        <>
          <FormSection title={t('onboarding.newModule')}>
            <div className="form-grid">
              <label className="field">
                <span>{t('onboarding.department')}</span>
                <select value={form.department_id} onChange={(e) => setForm({ ...emptyForm, department_id: e.target.value })}>
                  <option value="">—</option>
                  {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('onboarding.specialty')}</span>
                <select value={form.speciality_id} onChange={(e) => setForm({ ...form, speciality_id: e.target.value })} disabled={!form.department_id}>
                  <option value="">—</option>
                  {specs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('onboarding.cycle')}</span>
                <select value={form.cycle_id} onChange={(e) => setForm({ ...form, cycle_id: e.target.value, level_id: '', period_id: '' })}>
                  <option value="">—</option>
                  {univCycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('onboarding.level')}</span>
                <select value={form.level_id} onChange={(e) => setForm({ ...form, level_id: e.target.value, period_id: '' })} disabled={!form.cycle_id}>
                  <option value="">—</option>
                  {filteredLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('onboarding.period')}</span>
                <select value={form.period_id} onChange={(e) => setForm({ ...form, period_id: e.target.value })} disabled={!form.level_id}>
                  <option value="">—</option>
                  {filteredPeriods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('onboarding.moduleName')}</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>{t('common.code')}</span>
                <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </label>
            </div>
            <button type="button" className="btn btn--primary" onClick={save} disabled={saving}>
              {saving ? t('onboarding.saving') : t('common.save')}
            </button>
          </FormSection>
          <WizardActions
            onNext={() => setPhase('list')}
            nextLabel={t('onboarding.nextModules')}
            nextDisabled={univModules.length === 0}
          />
        </>
      )}

      {phase === 'list' && (
        <>
          <GlassCard className="list-panel">
            <h2>{t('onboarding.modulesAdded')}</h2>
            <ul className="entity-list">
              {univModules.map((m) => (
                <li key={m.id}>
                  <strong>{m.name}</strong> [{m.code}]
                  <EditIconButton
                    onClick={() => {
                      const lvl = levels.find((l) => l.id === m.level_id);
                      setEditId(m.id);
                      setForm({
                        department_id: m.department_id,
                        speciality_id: m.speciality_id,
                        cycle_id: lvl?.cycle_id || '',
                        level_id: m.level_id,
                        period_id: m.period_id,
                        name: m.name,
                        code: m.code,
                      });
                      setPhase('add');
                    }}
                  />
                </li>
              ))}
            </ul>
          </GlassCard>
          <WizardActions
            onBack={() => setPhase('add')}
            onNext={() => navigate('/admin/onboarding/matieres')}
          />
        </>
      )}
    </div>
  );
}
