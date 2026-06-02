import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/GlassCard';

export default function NiveauxPage() {
  const { cycles, addLevel } = useMedrasty();
  const { addToast } = useToast();
  const [form, setForm] = useState({ cycle_id: '', name: '', order: 1 });

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.cycle_id) return;
    addLevel(form);
    addToast('Niveau ajouté.');
    setForm({ cycle_id: '', name: '', order: 1 });
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Ajouter un niveau</h1>
          <p className="page-header__sub">Chaque niveau est rattaché à un cycle académique.</p>
        </div>
        <Link to="/academique-liste" className="btn btn--ghost btn--sm">
          ← Voir la structure académique
        </Link>
      </header>

      <GlassCard className="form-section">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>Cycle</span>
            <select value={form.cycle_id} onChange={(e) => setForm({ ...form, cycle_id: e.target.value })} required>
              <option value="">— Choisir un cycle —</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.institution_type === 'university' ? 'Université' : 'École'})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Nom du niveau</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: L1, Terminale D..." required />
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
