import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';

const STATUS_LABELS = {
  paid: 'Payé',
  partial: 'Partiel',
  overdue: 'En retard',
  pending: 'En attente',
};

export default function FeesPage() {
  const { fees, payments, students, levels, addFee, updatePayment } = useManager();
  const { addToast } = useToast();

  const [feeForm, setFeeForm] = useState({ label: '', amount: '', level_id: '' });
  const [statusFilter, setStatusFilter] = useState('all');

  const studentName = (id) => {
    const s = students.find((x) => x.id === id);
    return s ? `${s.first_name} ${s.last_name}` : `#${id}`;
  };

  const feeLabel = (id) => fees.find((f) => f.id === id)?.label || '—';

  const summary = useMemo(() => {
    const totalDue = payments.reduce((a, p) => a + p.amount_due, 0);
    const totalPaid = payments.reduce((a, p) => a + p.amount_paid, 0);
    const overdue = payments.filter((p) => p.status === 'overdue').length;
    return { totalDue, totalPaid, overdue };
  }, [payments]);

  const paymentRows = useMemo(() => {
    return payments.filter((p) => statusFilter === 'all' || p.status === statusFilter);
  }, [payments, statusFilter]);

  const submitFee = (e) => {
    e.preventDefault();
    if (!feeForm.label.trim()) return;
    addFee(feeForm);
    addToast('Type de frais ajouté.');
    setFeeForm({ label: '', amount: '', level_id: '' });
  };

  const markPaid = (id) => {
    const p = payments.find((x) => x.id === id);
    if (!p) return;
    updatePayment(id, {
      amount_paid: p.amount_due,
      status: 'paid',
      paid_at: new Date().toISOString().slice(0, 10),
    });
    addToast('Paiement marqué comme soldé.');
  };

  const feeColumns = [
    { key: 'label', label: 'Libellé' },
    {
      key: 'amount',
      label: 'Montant (MRU)',
      render: (r) => r.amount.toLocaleString('fr-FR'),
    },
    {
      key: 'level',
      label: 'Niveau',
      render: (r) =>
        r.level_id ? levels.find((l) => l.id === r.level_id)?.name || '—' : 'Tous',
    },
  ];

  const paymentColumns = [
    { key: 'student', label: 'Élève', render: (r) => studentName(r.student_id) },
    { key: 'fee', label: 'Frais', render: (r) => feeLabel(r.fee_id) },
    {
      key: 'due',
      label: 'Dû',
      render: (r) => `${r.amount_paid.toLocaleString('fr-FR')} / ${r.amount_due.toLocaleString('fr-FR')} MRU`,
    },
    {
      key: 'status',
      label: 'Statut',
      render: (r) => (
        <span className={`status-pill status-pill--${r.status}`}>
          {STATUS_LABELS[r.status]}
        </span>
      ),
    },
    { key: 'due_date', label: 'Échéance' },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) =>
        r.status !== 'paid' ? (
          <button type="button" className="btn btn--sm btn--primary" onClick={() => markPaid(r.id)}>
            Valider paiement
          </button>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Finances & cotisations</h1>
        <p className="page-header__sub">
          Suivi des frais scolaires et des paiements des familles.
        </p>
      </header>

      <div className="stat-tiles stat-tiles--inline">
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">Total attendu</span>
          <strong className="stat-tile__value">{summary.totalDue.toLocaleString('fr-FR')} MRU</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">Encaissé</span>
          <strong className="stat-tile__value">{summary.totalPaid.toLocaleString('fr-FR')} MRU</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">Dossiers en retard</span>
          <strong className="stat-tile__value">{summary.overdue}</strong>
        </div>
      </div>

      <div className="two-col-layout">
        <GlassCard className="form-card">
          <h2>Grille des frais</h2>
          <form className="form-grid form-grid--compact" onSubmit={submitFee}>
            <label className="field">
              <span>Libellé</span>
              <input
                value={feeForm.label}
                onChange={(e) => setFeeForm({ ...feeForm, label: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Montant (MRU)</span>
              <input
                type="number"
                value={feeForm.amount}
                onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Niveau (optionnel)</span>
              <select
                value={feeForm.level_id}
                onChange={(e) => setFeeForm({ ...feeForm, level_id: e.target.value })}
              >
                <option value="">Tous les niveaux</option>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn btn--primary">
              Ajouter
            </button>
          </form>
          <DataTable columns={feeColumns} rows={fees} emptyMessage="Aucun frais défini." />
        </GlassCard>

        <div>
          <div className="filter-chips">
            {['all', 'paid', 'partial', 'overdue'].map((s) => (
              <button
                key={s}
                type="button"
                className={`chip ${statusFilter === s ? 'chip--active' : ''}`}
                onClick={() => setStatusFilter(s)}
              >
                {s === 'all' ? 'Tous' : STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          <DataTable
            columns={paymentColumns}
            rows={paymentRows}
            emptyMessage="Aucun paiement."
          />
        </div>
      </div>
    </div>
  );
}
