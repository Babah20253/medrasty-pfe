import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/GlassCard';

export default function PeriodesPage() {
  const { cycles, levels, addPeriod } = useMedrasty();
  const { addToast } = useToast();
  const [form, setForm] = useState({ cycle_id: '', level_id: '', name: '', type: 'semester', order: 1 });

  const filteredLevels = useMemo(() => {
    if (!form.cycle_id) return [];
    return levels.filter((l) => l.cycle_id === Number(form.cycle_id));
  }, [levels, form.cycle_id]);

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.level_id) return;
    addPeriod(form);
    addToast('Période ajoutée.');
    setForm({ cycle_id: '', level_id: '', name: '', type: 'semester', order: 1 });
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Ajouter une période</h1>
          <p className="page-header__sub">Semestres ou trimestres selon le niveau.</p>
        </div>
        <Link to="/academique-liste" className="btn btn--ghost btn--sm">
          ← Voir la structure académique
        </Link>
      </header>

      <GlassCard className="form-section">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>Cycle</span>
            <select value={form.cycle_id} onChange={(e) => setForm({ ...form, cycle_id: e.target.value, level_id: '' })}>
              <option value="">— Choisir un cycle —</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Niveau</span>
            <select value={form.level_id} onChange={(e) => setForm({ ...form, level_id: e.target.value })} required disabled={!form.cycle_id}>
              <option value="">— Choisir un niveau —</option>
              {filteredLevels.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Nom</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Semestre 1, Trimestre 2..." required />
          </label>
          <label className="field">
            <span>Type</span>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="semester">Semestre</option>
              <option value="trimester">Trimestre</option>
            </select>
          </label>
          <label className="field">
            <span>Ordre</span>
            <input type="number" min={1} value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
          </label>
          <div className="field field--actions">
            <button type="submit" className="btn btn--primary">Enregistrer</button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
