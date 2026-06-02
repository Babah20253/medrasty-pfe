import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import UniversitySelect from './UniversitySelect';
import GlassCard from '../../components/GlassCard';

const EMPTY = {
  department_id: '',
  speciality_id: '',
  cycle_id: '',
  level_id: '',
  period_id: '',
  name: '',
  code: '',
};

export default function ModulesManagePage() {
  const {
    onboardingUniversityId,
    setOnboardingUniversityId,
    departments,
    specialities,
    cycles,
    levels,
    periods,
    addModule,
  } = useMedrasty();
  const { addToast } = useToast();

  const [univId, setUnivId] = useState(onboardingUniversityId || '');
  const [form, setForm] = useState(EMPTY);

  const activeUniv = univId || onboardingUniversityId;

  const depts          = departments.filter((d) => d.institution_id === activeUniv);
  const specs          = useMemo(() => specialities.filter((s) => s.department_id === Number(form.department_id)), [specialities, form.department_id]);
  const univCycles     = cycles.filter((c) => c.institution_type === 'university');
  const filteredLevels = levels.filter((l) => l.cycle_id === Number(form.cycle_id));
  const filteredPeriods= periods.filter((p) => p.level_id === Number(form.level_id));

  const save = () => {
    if (!activeUniv || !form.name.trim()) {
      addToast('Sélectionnez une université et saisissez un nom.'); return;
    }
    addModule({ ...form, institution_id: activeUniv });
    addToast('Module enregistré.');
    setForm(EMPTY);
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Nouveau module</h1>
          <p className="page-header__sub">Associez un module à une université, département, niveau et période.</p>
        </div>
        <Link to="/modules-liste" className="btn btn--ghost btn--sm">
          Voir tous les modules →
        </Link>
      </header>

      <GlassCard className="form-section">
        <UniversitySelect
          value={activeUniv}
          onChange={(id) => {
            setUnivId(id);
            setOnboardingUniversityId(id);
            setForm(EMPTY);
          }}
        />

        {activeUniv && (
          <div className="form-grid" style={{ marginTop: '1.5rem' }}>
            <label className="field">
              <span>Département</span>
              <select value={form.department_id} onChange={(e) => setForm({ ...EMPTY, department_id: e.target.value })}>
                <option value="">— Sélectionner —</option>
                {depts.map((d) => <option key={d.id} value={d.id}>{d.name} [{d.code}]</option>)}
              </select>
            </label>

            <label className="field">
              <span>Spécialité</span>
              <select value={form.speciality_id} onChange={(e) => setForm({ ...form, speciality_id: e.target.value })} disabled={!form.department_id}>
                <option value="">— Sélectionner —</option>
                {specs.map((s) => <option key={s.id} value={s.id}>{s.name} [{s.code}]</option>)}
              </select>
            </label>

            <label className="field">
              <span>Cycle</span>
              <select value={form.cycle_id} onChange={(e) => setForm({ ...form, cycle_id: e.target.value, level_id: '', period_id: '' })}>
                <option value="">— Sélectionner —</option>
                {univCycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>

            <label className="field">
              <span>Niveau</span>
              <select value={form.level_id} onChange={(e) => setForm({ ...form, level_id: e.target.value, period_id: '' })} disabled={!form.cycle_id}>
                <option value="">— Sélectionner —</option>
                {filteredLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </label>

            <label className="field">
              <span>Période</span>
              <select value={form.period_id} onChange={(e) => setForm({ ...form, period_id: e.target.value })} disabled={!form.level_id}>
                <option value="">— Sélectionner —</option>
                {filteredPeriods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>

            <label className="field">
              <span>Nom du module</span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Programmation Mobile" />
            </label>

            <label className="field">
              <span>Code</span>
              <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="Ex: INFO301" />
            </label>
          </div>
        )}

        <div className="wizard-actions" style={{ marginTop: '1.5rem' }}>
          <button type="button" className="btn btn--primary" onClick={save} disabled={!activeUniv}>
            Enregistrer le module
          </button>
        </div>
      </GlassCard>
    </div>
  );
}
