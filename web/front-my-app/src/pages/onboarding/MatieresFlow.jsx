import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import { WizardHeader, WizardActions, FormSection } from '../../components/WizardShell';
import GlassCard from '../../components/GlassCard';
import { EditIconButton } from '../../components/actions/RowActionButtons';

export default function MatieresFlow() {
  const navigate = useNavigate();
  const {
    onboardingUniversityId,
    institutions,
    modules,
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

  const univId = onboardingUniversityId;
  const univ = institutions.find((i) => i.id === univId);
  const univModules = modules.filter((m) => m.institution_id === univId);
  const currentMod = univModules[modIndex];
  const univSubjects = subjects.filter((s) => s.module_id != null && univModules.some((m) => m.id === s.module_id));

  if (!univModules.length) {
    return (
      <div className="page">
        <p>Ajoutez des modules d&apos;abord.</p>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/onboarding/modules')}>
          Modules
        </button>
      </div>
    );
  }

  const save = () => {
    if (!form.name.trim() || !currentMod) return;
    const payload = {
      module_id: currentMod.id,
      level_id: currentMod.level_id,
      name: form.name,
      coefficient: form.coefficient,
    };
    if (editId) {
      updateSubject(editId, payload);
      addToast('Matière mise à jour.');
      setEditId(null);
    } else {
      addSubject(payload);
      addToast('Matière enregistrée.');
    }
    setForm({ name: '', coefficient: 1 });
  };

  const finishOnboarding = () => {
    clearOnboarding();
    navigate('/universites');
  };

  return (
    <div className="page">
      <WizardHeader
        title="Matières"
        subtitle={univ?.name}
        phase={phase === 'add' ? `Module ${modIndex + 1}/${univModules.length}` : 'Liste'}
      />

      {phase === 'add' && currentMod && (
        <>
          <FormSection title={`Module : ${currentMod.name} [${currentMod.code}]`}>
            <div className="form-grid">
              <label className="field">
                <span>Nom de la matière</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>Coefficient</span>
                <input
                  type="number"
                  step="0.5"
                  min={1}
                  value={form.coefficient}
                  onChange={(e) => setForm({ ...form, coefficient: e.target.value })}
                />
              </label>
            </div>
            <div className="wizard-actions">
              <button type="button" className="btn btn--primary" onClick={save}>
                Enregistrer
              </button>
              {modIndex < univModules.length - 1 && (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => {
                    setModIndex((i) => i + 1);
                    setForm({ name: '', coefficient: 1 });
                  }}
                >
                  Module suivant
                </button>
              )}
              {modIndex === univModules.length - 1 && (
                <button type="button" className="btn btn--ghost" onClick={() => setPhase('list')}>
                  Voir toutes les matières
                </button>
              )}
            </div>
          </FormSection>
        </>
      )}

      {phase === 'list' && (
        <>
          <GlassCard className="list-panel">
            <h2>Matières ajoutées</h2>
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
            onBack={() => {
              setPhase('add');
              setModIndex(0);
            }}
            onNext={finishOnboarding}
            nextLabel="Terminer — Universités"
          />
        </>
      )}
    </div>
  );
}
