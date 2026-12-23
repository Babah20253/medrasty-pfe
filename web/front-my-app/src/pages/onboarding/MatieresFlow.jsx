import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import { WizardHeader, WizardActions, FormSection } from '../../components/WizardShell';
import GlassCard from '../../components/GlassCard';
import { EditIconButton } from '../../components/actions/RowActionButtons';

export default function MatieresFlow() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const {
    onboardingUniversityId,
    institutions,
    modules,
    levels,
    subjects,
    addSubject,
    updateSubject,
    clearOnboarding,
  } = useMedrasty();
  const { addToast } = useToast();
  const [phase, setPhase] = useState('add');
  const [modIndex, setModIndex] = useState(0);
  const [form, setForm] = useState({ name: '', coefficient: 1 });
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const univId = onboardingUniversityId;
  const univ = institutions.find((i) => i.id === univId);
  const univModules = modules.filter((m) => m.institution_id === univId || m.institution_id === Number(univId));
  const currentMod = univModules[modIndex];
  const univSubjects = subjects.filter((s) => s.module_id != null && univModules.some((m) => m.id === s.module_id));

  if (!univModules.length) {
    return (
      <div className="page">
        <p>{t('onboarding.noModuleMsg')}</p>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/admin/onboarding/modules')}>
          {t('onboarding.modulesBtn')}
        </button>
      </div>
    );
  }

  const save = async () => {
    if (!form.name.trim() || !currentMod) return;

    // Dériver cycle_id depuis level
    const level = levels.find((l) => l.id === currentMod.level_id);
    const cycleId = level?.cycle_id;

    if (!cycleId) {
      addToast(t('onboarding.cycleError'));
      return;
    }

    setSaving(true);
    try {
      if (editId) {
        await updateSubject(editId, { name: form.name, coefficient: Number(form.coefficient) || 1 });
        addToast(t('onboarding.matiereUpdated'));
        setEditId(null);
      } else {
        await addSubject({
          mode: 'university',
          university_id: Number(univId) || univId,
          department_id: currentMod.department_id,
          specialty_id: currentMod.speciality_id,
          cycle_id: cycleId,
          level_id: currentMod.level_id,
          period_id: currentMod.period_id,
          module_id: currentMod.id,
          name: form.name,
          coefficient: Number(form.coefficient) || 1,
        });
        addToast(t('onboarding.matiereAdded'));
      }
      setForm({ name: '', coefficient: 1 });
    } catch (err) {
      addToast(err.message || t('onboarding.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const finishOnboarding = () => {
    clearOnboarding();
    navigate('/admin/universites');
  };

  return (
    <div className="page">
      <WizardHeader
        title={t('onboarding.matieresTitle')}
        subtitle={univ?.name}
        phase={phase === 'add' ? `${t('onboarding.newModule')} ${modIndex + 1}/${univModules.length}` : t('onboarding.phaseList')}
      />

      {phase === 'add' && currentMod && (
        <>
          <FormSection title={`${t('onboarding.newModule')} : ${currentMod.name} [${currentMod.code}]`}>
            <div className="form-grid">
              <label className="field">
                <span>{t('onboarding.matiereName')}</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={saving} />
              </label>
              <label className="field">
                <span>{t('onboarding.coefficient')}</span>
                <input
                  type="number"
                  step="0.5"
                  min={1}
                  value={form.coefficient}
                  onChange={(e) => setForm({ ...form, coefficient: e.target.value })}
                  disabled={saving}
                />
              </label>
            </div>
            <div className="wizard-actions">
              <button type="button" className="btn btn--primary" onClick={save} disabled={saving}>
                {saving ? t('onboarding.saving') : t('common.save')}
              </button>
              {modIndex < univModules.length - 1 && (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => { setModIndex((i) => i + 1); setForm({ name: '', coefficient: 1 }); }}
                  disabled={saving}
                >
                  {t('onboarding.nextModule')}
                </button>
              )}
              {modIndex === univModules.length - 1 && (
                <button type="button" className="btn btn--ghost" onClick={() => setPhase('list')} disabled={saving}>
                  {t('onboarding.viewAll')}
                </button>
              )}
            </div>
          </FormSection>
        </>
      )}

      {phase === 'list' && (
        <>
          <GlassCard className="list-panel">
            <h2>{t('onboarding.matieresAdded')}</h2>
            <ul className="entity-list">
              {univSubjects.map((s) => {
                const m = univModules.find((x) => x.id === s.module_id);
                return (
                  <li key={s.id}>
                    <span>
                      <em>{m?.name}</em> — <strong>{s.name}</strong> (coef. {s.coefficient})
                    </span>
                    <EditIconButton
                      onClick={() => {
                        setEditId(s.id);
                        setForm({ name: s.name, coefficient: s.coefficient });
                        setModIndex(univModules.findIndex((x) => x.id === s.module_id));
                        setPhase('add');
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          </GlassCard>
          <WizardActions
            onBack={() => { setPhase('add'); setModIndex(0); }}
            onNext={finishOnboarding}
            nextLabel={t('onboarding.finishBtn')}
          />
        </>
      )}
    </div>
  );
}
