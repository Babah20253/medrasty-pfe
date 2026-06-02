import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import { WizardHeader, WizardActions, FormSection } from '../../components/WizardShell';
import GlassCard from '../../components/GlassCard';
import { EditIconButton } from '../../components/actions/RowActionButtons';

export default function SpecialitesFlow() {
  const navigate = useNavigate();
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

  const univId = onboardingUniversityId;
  const univ = institutions.find((i) => i.id === univId);
  const depts = departments.filter((d) => d.institution_id === univId);
  const currentDept = depts[deptIndex];
  const specs = specialities.filter((s) => depts.some((d) => d.id === s.department_id));

  if (!univId || !depts.length) {
    return (
      <div className="page">
        <p>Ajoutez d&apos;abord des départements.</p>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/onboarding/departements')}>
          Retour départements
        </button>
      </div>
    );
  }

  const save = () => {
    if (!form.name.trim() || !form.code.trim() || !currentDept) return;
    if (editId) {
      updateSpeciality(editId, form);
      addToast('Spécialité mise à jour.');
      setEditId(null);
    } else {
      addSpeciality({ ...form, department_id: currentDept.id });
      addToast('Spécialité enregistrée.');
    }
    setForm({ name: '', code: '' });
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
        title="Spécialités"
        subtitle={univ ? `Université : ${univ.name}` : ''}
        phase={phase === 'add' ? `Département ${deptIndex + 1}/${depts.length}` : 'Liste'}
      />

      {phase === 'add' && currentDept && (
        <>
          <FormSection title={`Département : ${currentDept.name}`}>
            <div className="form-grid">
              <label className="field">
                <span>Nom de la spécialité</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>Code</span>
                <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </label>
            </div>
            <div className="wizard-actions">
              <button type="button" className="btn btn--primary" onClick={save}>
                Enregistrer
              </button>
              {deptIndex < depts.length - 1 && (
                <button type="button" className="btn btn--ghost" onClick={nextDept}>
                  Département suivant
                </button>
              )}
              {deptIndex === depts.length - 1 && specs.length > 0 && (
                <button type="button" className="btn btn--ghost" onClick={() => setPhase('list')}>
                  Voir toutes les spécialités
                </button>
              )}
            </div>
          </FormSection>
        </>
      )}

      {phase === 'list' && (
        <>
          <GlassCard className="list-panel">
            <h2>Spécialités ajoutées</h2>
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
            onBack={() => {
              setPhase('add');
              setDeptIndex(0);
            }}
            onNext={() => navigate('/onboarding/modules')}
          />
        </>
      )}
    </div>
  );
}
