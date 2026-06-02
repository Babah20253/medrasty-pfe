import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import { WizardHeader, WizardActions, FormSection } from '../../components/WizardShell';
import GlassCard from '../../components/GlassCard';
import { EditIconButton } from '../../components/actions/RowActionButtons';

export default function DepartementsFlow() {
  const navigate = useNavigate();
  const { onboardingUniversityId, institutions, departments, addDepartment, updateDepartment } =
    useMedrasty();
  const { addToast } = useToast();
  const [phase, setPhase] = useState('add');
  const [form, setForm] = useState({ name: '', code: '' });
  const [editId, setEditId] = useState(null);

  const univId = onboardingUniversityId;
  const univ = institutions.find((i) => i.id === univId);
  const depts = departments.filter((d) => d.institution_id === univId);

  if (!univId || !univ) {
    return (
      <div className="page">
        <p>Aucune université en cours de configuration. Créez une institution université d&apos;abord.</p>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/institution')}>
          Créer une institution
        </button>
      </div>
    );
  }

  const save = () => {
    if (!form.name.trim() || !form.code.trim()) return;
    if (editId) {
      updateDepartment(editId, form);
      addToast('Département mis à jour.');
      setEditId(null);
    } else {
      addDepartment({ ...form, institution_id: univId });
      addToast('Département enregistré.');
    }
    setForm({ name: '', code: '' });
  };

  return (
    <div className="page">
      <WizardHeader
        title="Départements"
        subtitle={`Université : ${univ.name}`}
        phase={phase === 'add' ? 'Ajout' : 'Liste'}
      />

      {phase === 'add' && (
        <>
          <FormSection title="Ajouter un département">
            <div className="form-grid">
              <label className="field">
                <span>Nom</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>Code</span>
                <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </label>
            </div>
            <button type="button" className="btn btn--primary" onClick={save}>
              Enregistrer
            </button>
          </FormSection>
          {depts.length > 0 && (
            <p className="hint">{depts.length} département(s) déjà ajouté(s).</p>
          )}
          <WizardActions
            onNext={() => setPhase('list')}
            nextLabel="Suivant — Voir la liste"
            nextDisabled={depts.length === 0}
          />
        </>
      )}

      {phase === 'list' && (
        <>
          <GlassCard className="list-panel">
            <h2>Départements ajoutés</h2>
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
            onNext={() => navigate('/onboarding/specialites')}
          />
        </>
      )}
    </div>
  );
}
