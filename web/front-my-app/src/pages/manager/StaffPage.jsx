import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { ActiveToggleButton, DeleteIconButton, EditIconButton, RowActions } from '../../components/actions/RowActionButtons';

export default function StaffPage() {
  const { t } = useLanguage();
  const { staff, globalSearch, addStaff, updateStaff, toggleStaffActive, deleteStaff } = useManager();
  const { addToast } = useToast();

  const ROLE_LABELS = useMemo(() => ({
    teacher:    t('manager.staffPage.roleTeacher'),
    supervisor: t('manager.staffPage.roleSupervisor'),
    secretary:  t('manager.staffPage.roleSecretary'),
    director:   t('activityLogs.role_director'),
    parent:     t('activityLogs.role_parent'),
  }), [t]);

  const [form, setForm] = useState({ name: '', role: 'teacher', phone: '', password: '', subject: '', email: '', rating: 4, hired_at: '' });
  const [editId, setEditId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [filterRole, setFilterRole] = useState('all');
  const [saving, setSaving] = useState(false);

  const q = globalSearch.trim().toLowerCase();
  const rows = useMemo(() => staff.filter((m) => {
    if (filterRole !== 'all' && m.role !== filterRole) return false;
    if (!q) return true;
    const hay = `${m.name} ${m.subject} ${m.email} ${ROLE_LABELS[m.role]}`.toLowerCase();
    return hay.includes(q);
  }), [staff, filterRole, q, ROLE_LABELS]);

  const reset = () => {
    setForm({ name: '', role: 'teacher', phone: '', password: '', subject: '', email: '', rating: 4, hired_at: new Date().toISOString().slice(0, 10) });
    setEditId(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { addToast(t('manager.staffPage.nameRequired'), 'error'); return; }
    if (!editId) {
      if (!form.phone.trim()) { addToast(t('manager.staffPage.phoneRequired'), 'error'); return; }
      if (!form.password || form.password.length < 6) { addToast(t('manager.staffPage.passwordRequired'), 'error'); return; }
    }
    setSaving(true);
    try {
      if (editId) {
        await updateStaff(editId, form);
        addToast(t('manager.staffPage.updated'));
      } else {
        await addStaff(form);
        addToast(t('manager.staffPage.created'));
      }
      reset();
    } catch (err) {
      addToast(err?.message || t('manager.staffPage.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const columns = useMemo(() => [
    { key: 'name', label: t('common.name') },
    { key: 'role', label: t('manager.staffPage.roleLabel'), render: (r) => ROLE_LABELS[r.role] || r.role },
    { key: 'subject', label: t('manager.staffPage.subjectFunc') },
    {
      key: 'rating',
      label: t('manager.staffPage.ratingCol'),
      render: (r) => (
        <span className={`rating-badge ${r.rating >= 4 ? 'rating-badge--good' : ''}`}>{r.rating} / 5</span>
      ),
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (r) => (
        <span className={`status-pill ${r.is_active ? 'status-pill--active' : 'status-pill--inactive'}`}>
          {r.is_active ? t('manager.staffPage.statusActive') : t('manager.staffPage.statusSuspended')}
        </span>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) => (
        <RowActions className="table-actions">
          <EditIconButton onClick={() => { setEditId(r.id); setForm({ name: r.name, role: r.role, subject: r.subject, phone: r.phone, email: r.email, rating: r.rating, hired_at: r.hired_at }); }} />
          <ActiveToggleButton active={r.is_active} onClick={() => toggleStaffActive(r.id)} />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </RowActions>
      ),
    },
  ], [t, ROLE_LABELS, toggleStaffActive]);

  const avgRating = staff.length > 0 ? (staff.reduce((a, m) => a + m.rating, 0) / staff.length).toFixed(1) : '—';

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('manager.staffPage.title')}</h1>
        <p className="page-header__sub">{t('manager.staffPage.subtitle')}</p>
      </header>

      <div className="stat-tiles stat-tiles--inline">
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">{t('manager.staffPage.totalStaff')}</span>
          <strong className="stat-tile__value">{staff.length}</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">{t('manager.staffPage.avgRating')}</span>
          <strong className="stat-tile__value">{avgRating}</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">{t('manager.staffPage.suspended')}</span>
          <strong className="stat-tile__value">{staff.filter((m) => !m.is_active).length}</strong>
        </div>
      </div>

      <GlassCard className="form-card">
        <h2>{editId ? t('manager.staffPage.editMember') : t('manager.staffPage.recruit')}</h2>
        <form className="form-grid" onSubmit={submit}>
          <label className="field"><span>{t('manager.staffPage.fullName')}</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field">
            <span>{t('manager.staffPage.roleLabel')}</span>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="teacher">{t('manager.staffPage.roleTeacher')}</option>
              <option value="supervisor">{t('manager.staffPage.roleSupervisor')}</option>
              <option value="secretary">{t('manager.staffPage.roleSecretary')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('common.phone')} {!editId && <span style={{ color: 'var(--c-danger, red)' }}>*</span>}</span>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={t('manager.staffPage.phonePlaceholder')} />
          </label>
          {!editId && (
            <label className="field">
              <span>{t('manager.staffPage.passwordLabel')} <span style={{ color: 'var(--c-danger, red)' }}>*</span></span>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={t('manager.staffPage.passwordPlaceholder')} />
            </label>
          )}
          <label className="field"><span>{t('manager.staffPage.subjectFunc')}</span><input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></label>
          <label className="field"><span>{t('manager.staffPage.emailLabel')}</span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label className="field">
            <span>{t('manager.staffPage.rating')}</span>
            <input type="number" min="1" max="5" step="0.1" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('common.saving') : t('common.save')}</button>
            {editId && <button type="button" className="btn btn--ghost" onClick={reset}>{t('common.cancel')}</button>}
          </div>
        </form>
      </GlassCard>

      <div className="filter-chips">
        {['all', 'teacher', 'supervisor', 'secretary'].map((r) => (
          <button key={r} type="button" className={`chip ${filterRole === r ? 'chip--active' : ''}`} onClick={() => setFilterRole(r)}>
            {r === 'all' ? t('common.all') : ROLE_LABELS[r]}
          </button>
        ))}
      </div>

      <DataTable columns={columns} rows={rows} emptyMessage={t('manager.staffPage.noStaff')} />

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={t('manager.staffPage.deleteTitle')}
        message={t('manager.staffPage.deleteMsg')}
        onConfirm={async () => {
          try { await deleteStaff(deleteId); addToast(t('manager.staffPage.deleted')); }
          catch (err) { addToast(err?.message || t('common.error'), 'error'); }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
