import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/GlassCard';

export default function CyclesPage() {
  const { addCycle } = useMedrasty();
  const { addToast } = useToast();
  const [form, setForm] = useState({ name: '', institution_type: 'university', order: 1 });

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addCycle(form);
    addToast('Cycle ajouté.');
    setForm({ name: '', institution_type: 'university', order: 1 });
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Ajouter un cycle</h1>
          <p className="page-header__sub">Structures globales utilisées par toutes les institutions.</p>
        </div>
        <Link to="/academique-liste" className="btn btn--ghost btn--sm">
          ← Voir la structure académique
        </Link>
      </header>

      <GlassCard className="form-section">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>Nom</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Licence, Master, Lycée..." required />
          </label>
          <label className="field">
            <span>Type d&apos;institution</span>
            <select value={form.institution_type} onChange={(e) => setForm({ ...form, institution_type: e.target.value })}>
              <option value="university">Université</option>
              <option value="school">École</option>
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
