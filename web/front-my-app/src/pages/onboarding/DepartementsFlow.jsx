import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import { WizardHeader, WizardActions, FormSection } from '../../components/WizardShell';
import GlassCard from '../../components/GlassCard';
import { EditIconButton } from '../../components/actions/RowActionButtons';

export default function DepartementsFlow() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { onboardingUniversityId, institutions, departments, addDepartment, updateDepartment } =
    useMedrasty();
  const { addToast } = useToast();
  const [phase, setPhase] = useState('add');
  const [form, setForm] = useState({ name: '', code: '' });
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const univId = onboardingUniversityId;
  const univ = institutions.find((i) => i.id === univId);
  const depts = departments.filter((d) => d.institution_id === univId || d.institution_id === Number(univId));

  if (!univId || !univ) {
    return (
      <div className="page">
        <p>{t('onboarding.noDeptMsg')}</p>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/admin/institution')}>
          {t('onboarding.createInstBtn')}
        </button>
      </div>
    );
  }

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      if (editId) {
        await updateDepartment(editId, form);
        addToast(t('onboarding.deptUpdated'));
        setEditId(null);
      } else {
        await addDepartment({ ...form, institution_id: univId });
        addToast(t('onboarding.deptAdded'));
      }
      setForm({ name: '', code: '' });
    } catch (err) {
      addToast(err.message || t('onboarding.saveError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <WizardHeader
        title={t('onboarding.deptsTitle')}
        subtitle={`${t('common.university')} : ${univ.name}`}
        phase={phase === 'add' ? t('onboarding.phaseAdd') : t('onboarding.phaseList')}
      />

      {phase === 'add' && (
        <>
          <FormSection title={t('onboarding.addDeptSection')}>
            <div className="form-grid">
              <label className="field">
                <span>{t('common.name')}</span>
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
          {depts.length > 0 && (
            <p className="hint">{depts.length} {t('onboarding.deptCount')}</p>
          )}
          <WizardActions
            onNext={() => setPhase('list')}
            nextLabel={t('onboarding.nextListDepts')}
            nextDisabled={depts.length === 0}
          />
        </>
      )}

      {phase === 'list' && (
        <>
          <GlassCard className="list-panel">
            <h2>{t('onboarding.deptsAdded')}</h2>
            <ul className="entity-list">
              {depts.map((d) => (
                <li key={d.id}>
                  <span>
                    <strong>{d.name}</strong> [{d.code}]
                  </span>
                  <EditIconButton
                    onClick={() => {
                      setEditId(d.id);
                      setForm({ name: d.name, code: d.code });
                      setPhase('add');
                    }}
                  />
                </li>
              ))}
            </ul>
          </GlassCard>
          <WizardActions
            onBack={() => setPhase('add')}
            onNext={() => navigate('/admin/onboarding/specialites')}
          />
        </>
      )}
    </div>
  );
}
