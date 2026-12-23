import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import { dateLocale } from '../../i18n/dateLocale';

export default function FeesPage() {
  const { fees, payments, students, levels, addFee, updatePayment } = useManager();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const STATUS_LABELS = useMemo(() => ({
    paid: t('manager.feesPage.statusPaid'),
    partial: t('manager.feesPage.statusPartial'),
    overdue: t('manager.feesPage.statusOverdue'),
    pending: t('manager.feesPage.statusPending'),
  }), [t]);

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
    addToast(t('manager.feesPage.feeAdded'));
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
    addToast(t('manager.feesPage.paymentMarked'));
  };

  const feeColumns = useMemo(() => [
    { key: 'label', label: t('manager.feesPage.labelLabel') },
    {
      key: 'amount',
      label: t('manager.feesPage.amountLabel'),
      render: (r) => r.amount.toLocaleString(dateLocale()),
    },
    {
      key: 'level',
      label: t('manager.feesPage.levelLabel'),
      render: (r) =>
        r.level_id ? levels.find((l) => l.id === r.level_id)?.name || '—' : t('manager.feesPage.allLevels'),
    },
  ], [t, levels]);

  const paymentColumns = useMemo(() => [
    { key: 'student', label: t('manager.feesPage.colStudent'), render: (r) => studentName(r.student_id) },
    { key: 'fee', label: t('manager.feesPage.colFee'), render: (r) => feeLabel(r.fee_id) },
    {
      key: 'due',
      label: t('manager.feesPage.colDue'),
      render: (r) => `${r.amount_paid.toLocaleString(dateLocale())} / ${r.amount_due.toLocaleString(dateLocale())} MRU`,
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (r) => (
        <span className={`status-pill status-pill--${r.status}`}>
          {STATUS_LABELS[r.status]}
        </span>
      ),
    },
    { key: 'due_date', label: t('manager.feesPage.colDueDate') },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) =>
        r.status !== 'paid' ? (
          <button type="button" className="btn btn--sm btn--primary" onClick={() => markPaid(r.id)}>
            {t('manager.feesPage.colValidate')}
          </button>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
  ], [t, STATUS_LABELS]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('manager.feesPage.title')}</h1>
        <p className="page-header__sub">
          {t('manager.feesPage.subtitle')}
        </p>
      </header>

      <div className="stat-tiles stat-tiles--inline">
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">{t('manager.feesPage.statTotalDue')}</span>
          <strong className="stat-tile__value">{summary.totalDue.toLocaleString(dateLocale())} MRU</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">{t('manager.feesPage.statCollected')}</span>
          <strong className="stat-tile__value">{summary.totalPaid.toLocaleString(dateLocale())} MRU</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">{t('manager.feesPage.statOverdue')}</span>
          <strong className="stat-tile__value">{summary.overdue}</strong>
        </div>
      </div>

      <div className="two-col-layout">
        <GlassCard className="form-card">
          <h2>{t('manager.feesPage.gridTitle')}</h2>
          <form className="form-grid form-grid--compact" onSubmit={submitFee}>
            <label className="field">
              <span>{t('manager.feesPage.labelLabel')}</span>
              <input
                value={feeForm.label}
                onChange={(e) => setFeeForm({ ...feeForm, label: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t('manager.feesPage.amountLabel')}</span>
              <input
                type="number"
                value={feeForm.amount}
                onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t('manager.feesPage.levelLabel')}</span>
              <select
                value={feeForm.level_id}
                onChange={(e) => setFeeForm({ ...feeForm, level_id: e.target.value })}
              >
                <option value="">{t('manager.feesPage.allLevels')}</option>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn btn--primary">
              {t('manager.feesPage.addBtn')}
            </button>
          </form>
          <DataTable columns={feeColumns} rows={fees} emptyMessage={t('manager.feesPage.noFees')} />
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
                {s === 'all' ? t('manager.feesPage.filterAll') : STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          <DataTable
            columns={paymentColumns}
            rows={paymentRows}
            emptyMessage={t('manager.feesPage.noPayments')}
          />
        </div>
      </div>
    </div>
  );
}
