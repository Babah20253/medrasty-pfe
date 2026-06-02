import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

  const univId = onboardingUniversityId;
  const univ = institutions.find((i) => i.id === univId);
  const depts = departments.filter((d) => d.institution_id === univId);
  const univModules = modules.filter((m) => m.institution_id === univId);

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

  const save = () => {
    const { department_id, speciality_id, level_id, period_id, name, code } = form;
    if (!department_id || !speciality_id || !level_id || !period_id || !name.trim() || !code.trim())
      return;
    const payload = {
      institution_id: univId,
      department_id,
      speciality_id,
      level_id,
      period_id,
      name,
      code,
    };
    if (editId) {
      updateModule(editId, payload);
      addToast('Module mis à jour.');
      setEditId(null);
    } else {
      addModule(payload);
      addToast('Module enregistré.');
    }
    setForm(emptyForm);
  };

  if (!univId) {
    return (
      <div className="page">
        <p>Configuration université requise.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <WizardHeader
        title="Modules"
        subtitle={univ?.name}
        phase={phase === 'add' ? 'Ajout — un module à la fois' : 'Liste'}
      />

      {phase === 'add' && (
        <>
          <FormSection title="Nouveau module">
            <div className="form-grid">
              <label className="field">
                <span>Département</span>
                <select
                  value={form.department_id}
                  onChange={(e) =>
                    setForm({ ...emptyForm, department_id: e.target.value })
                  }
                >
                  <option value="">—</option>
                  {depts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Spécialité</span>
                <select
                  value={form.speciality_id}
                  onChange={(e) => setForm({ ...form, speciality_id: e.target.value })}
                  disabled={!form.department_id}
                >
                  <option value="">—</option>
                  {specs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Cycle</span>
                <select
                  value={form.cycle_id}
                  onChange={(e) =>
                    setForm({ ...form, cycle_id: e.target.value, level_id: '', period_id: '' })
                  }
                >
                  <option value="">—</option>
                  {univCycles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Niveau</span>
                <select
                  value={form.level_id}
                  onChange={(e) =>
                    setForm({ ...form, level_id: e.target.value, period_id: '' })
                  }
                  disabled={!form.cycle_id}
                >
                  <option value="">—</option>
                  {filteredLevels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Période</span>
                <select
                  value={form.period_id}
                  onChange={(e) => setForm({ ...form, period_id: e.target.value })}
                  disabled={!form.level_id}
                >
                  <option value="">—</option>
                  {filteredPeriods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Nom du module</span>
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
          <WizardActions
            onNext={() => setPhase('list')}
            nextLabel="Suivant — Liste des modules"
            nextDisabled={univModules.length === 0}
          />
        </>
      )}

      {phase === 'list' && (
        <>
          <GlassCard className="list-panel">
            <h2>Modules ajoutés</h2>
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
            onNext={() => navigate('/onboarding/matieres')}
          />
        </>
      )}
    </div>
  );
}
