import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import { WizardHeader, WizardActions, FormSection } from '../../components/WizardShell';
import GlassCard from '../../components/GlassCard';
import { EditIconButton } from '../../components/actions/RowActionButtons';
import { useLanguage } from '../../context/LanguageContext';

export default function SpecialitesFlow() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const {
    onboardingUniversityId,
    institutions,
    departments,
    specialities,
    addSpeciality,
    updateSpeciality,
  } = useMedrasty();
  const { addToast } = useToast();
  const [phase, setPhase] = useState('add');
  const [deptIndex, setDeptIndex] = useState(0);
  const [form, setForm] = useState({ name: '', code: '' });
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const univId = onboardingUniversityId;
  const univ = institutions.find((i) => i.id === univId);
  const depts = departments.filter((d) => d.institution_id === univId || d.institution_id === Number(univId));
  const currentDept = depts[deptIndex];
  const specs = specialities.filter((s) => depts.some((d) => d.id === s.department_id));

  if (!univId || !depts.length) {
    return (
      <div className="page">
        <p>{t('ui.specFlow.addDeptsFirst')}</p>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/admin/onboarding/departements')}>
          {t('ui.specFlow.backToDepts')}
        </button>
      </div>
    );
  }

  const save = async () => {
    if (!form.name.trim() || !currentDept) return;
    setSaving(true);
    try {
      if (editId) {
        await updateSpeciality(editId, form);
        addToast(t('ui.specFlow.updated'));
        setEditId(null);
      } else {
        await addSpeciality({ ...form, department_id: currentDept.id });
        addToast(t('ui.specFlow.saved'));
      }
      setForm({ name: '', code: '' });
    } catch (err) {
      addToast(err.message || t('ui.specFlow.errSave'));
    } finally {
      setSaving(false);
    }
  };

  const nextDept = () => {
    if (deptIndex < depts.length - 1) {
      setDeptIndex((i) => i + 1);
      setForm({ name: '', code: '' });
    } else {
      setPhase('list');
    }
  };

  return (
    <div className="page">
      <WizardHeader
        title={t('ui.specFlow.title')}
        subtitle={univ ? t('ui.specFlow.university', { name: univ.name }) : ''}
        phase={phase === 'add' ? t('ui.specFlow.deptProgress', { n: deptIndex + 1, total: depts.length }) : t('ui.specFlow.list')}
      />

      {phase === 'add' && currentDept && (
        <>
          <FormSection title={t('ui.specFlow.department', { name: currentDept.name })}>
            <div className="form-grid">
              <label className="field">
                <span>{t('ui.specFlow.nameLabel')}</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>{t('ui.specFlow.codeLabel')}</span>
                <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </label>
            </div>
            <div className="wizard-actions">
              <button type="button" className="btn btn--primary" onClick={save} disabled={saving}>
                {saving ? t('common.saving') : t('common.save')}
              </button>
              {deptIndex < depts.length - 1 && (
                <button type="button" className="btn btn--ghost" onClick={nextDept} disabled={saving}>
                  {t('ui.specFlow.nextDept')}
                </button>
              )}
              {deptIndex === depts.length - 1 && specs.length > 0 && (
                <button type="button" className="btn btn--ghost" onClick={() => setPhase('list')} disabled={saving}>
                  {t('ui.specFlow.viewAll')}
                </button>
              )}
            </div>
          </FormSection>
        </>
      )}

      {phase === 'list' && (
        <>
          <GlassCard className="list-panel">
            <h2>{t('ui.specFlow.added')}</h2>
            <ul className="entity-list">
              {specs.map((s) => {
                const d = depts.find((x) => x.id === s.department_id);
                return (
                  <li key={s.id}>
                    <span>
                      <em>{d?.name}</em> — <strong>{s.name}</strong> [{s.code}]
                    </span>
                    <EditIconButton
                      onClick={() => {
                        setEditId(s.id);
                        setForm({ name: s.name, code: s.code });
                        setPhase('add');
                        setDeptIndex(depts.findIndex((x) => x.id === s.department_id));
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          </GlassCard>
          <WizardActions
            onBack={() => { setPhase('add'); setDeptIndex(0); }}
            onNext={() => navigate('/admin/onboarding/modules')}
          />
        </>
      )}
    </div>
  );
}
