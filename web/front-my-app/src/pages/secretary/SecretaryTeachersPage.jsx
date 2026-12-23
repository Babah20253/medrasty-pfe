import React, { useMemo, useState } from 'react';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import ProfilePanel, { ProfileRow } from '../../components/secretary/ProfilePanel';
import { DeleteIconButton, EditIconButton } from '../../components/actions/RowActionButtons';

const EMPTY_CREATE = { full_name: '', phone: '', password: '' };
const EMPTY_EDIT   = { full_name: '', phone: '' };

export default function SecretaryTeachersPage() {
  const { teachers, sections, globalSearch, addStaff, updateStaff, deleteStaff } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const [createForm, setCreateForm] = useState(EMPTY_CREATE);
  const [editId,     setEditId]     = useState(null);
  const [editForm,   setEditForm]   = useState(EMPTY_EDIT);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteId,   setDeleteId]   = useState(null);
  const [saving,     setSaving]     = useState(false);

  const q = globalSearch.trim().toLowerCase();
  const rows = useMemo(() => {
    if (!q) return teachers;
    return teachers.filter((t) =>
      `${t.name} ${t.phone}`.toLowerCase().includes(q)
    );
  }, [teachers, q]);

  const selected = teachers.find((t) => t.id === selectedId);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!createForm.full_name.trim() || !createForm.phone.trim() || createForm.password.length < 6) {
      addToast(t('secretary.teachersPage.requiredFields'), 'error');
      return;
    }
    setSaving(true);
    try {
      await addStaff({ name: createForm.full_name.trim(), phone: createForm.phone.trim(), password: createForm.password, role: 'teacher' });
      addToast(t('secretary.teachersPage.added'));
      setCreateForm(EMPTY_CREATE);
    } catch (err) {
      addToast(err.message || t('secretary.teachersPage.addError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (t) => {
    setEditId(t.id);
    setEditForm({ full_name: t.name || '', phone: t.phone || '' });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editForm.full_name.trim()) { addToast(t('secretary.teachersPage.nameRequired'), 'error'); return; }
    setSaving(true);
    try {
      await updateStaff(editId, { name: editForm.full_name.trim(), phone: editForm.phone.trim() });
      addToast(t('secretary.teachersPage.updated'));
      setEditId(null);
    } catch (err) {
      addToast(err.message || t('secretary.teachersPage.updateError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const columns = useMemo(() => [
    { key: 'name',  label: t('secretary.teachersPage.colFullName') },
    { key: 'phone', label: t('secretary.teachersPage.colPhone') },
    {
      key: 'status', label: t('secretary.teachersPage.colStatus'),
      render: (r) => <span className={`status-pill ${r.is_active ? 'status-pill--active' : 'status-pill--inactive'}`}>{r.is_active ? t('secretary.teachersPage.statusActive') : t('secretary.teachersPage.statusSuspended')}</span>,
    },
    {
      key: 'actions', label: t('common.actions'),
      render: (r) => (
        <div className="table-actions">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSelectedId(r.id)}>{t('secretary.teachersPage.profile')}</button>
          <EditIconButton onClick={() => startEdit(r)} />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </div>
      ),
    },
  ], [t]);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.teachersPage.title')}</h1>
          <p className="page-header__sub">{teachers.length} {t('secretary.teachersPage.count')}</p>
        </div>
      </header>

      <div className="registry-layout">
        <div className="registry-layout__main">

          {!editId && (
            <GlassCard className="form-card">
              <h2>{t('secretary.teachersPage.newTeacher')}</h2>
              <form className="form-grid" onSubmit={handleCreate}>
                <label className="field">
                  <span>{t('secretary.teachersPage.fullName')}</span>
                  <input value={createForm.full_name} onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })} />
                </label>
                <label className="field">
                  <span>{t('secretary.teachersPage.phone')}</span>
                  <input type="tel" value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} />
                </label>
                <label className="field">
                  <span>{t('secretary.teachersPage.password')}</span>
                  <input type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} placeholder={t('secretary.teachersPage.passwordPlaceholder')} />
                </label>
                <div className="form-actions">
                  <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('secretary.teachersPage.adding') : t('secretary.teachersPage.addBtn')}</button>
                </div>
              </form>
            </GlassCard>
          )}

          {editId && (
            <GlassCard className="form-card">
              <h2>{t('secretary.teachersPage.editTeacher')}</h2>
              <form className="form-grid" onSubmit={handleUpdate}>
                <label className="field">
                  <span>{t('secretary.teachersPage.fullName')}</span>
                  <input value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} autoFocus />
                </label>
                <label className="field">
                  <span>{t('secretary.teachersPage.phone')}</span>
                  <input type="tel" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                </label>
                <div className="form-actions">
                  <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('secretary.teachersPage.saving') : t('secretary.teachersPage.saveBtn')}</button>
                  <button type="button" className="btn btn--ghost" onClick={() => setEditId(null)} disabled={saving}>{t('common.cancel')}</button>
                </div>
              </form>
            </GlassCard>
          )}

          <DataTable columns={columns} rows={rows} emptyMessage={t('secretary.teachersPage.noData')} />
        </div>

        {selected && (
          <ProfilePanel title={`${t('secretary.teachersPage.profile')} — ${selected.name}`} onClose={() => setSelectedId(null)}>
            <ProfileRow label={t('secretary.teachersPage.profilePhone')} value={selected.phone} />
            <ProfileRow label={t('secretary.teachersPage.profileStatus')} value={selected.is_active ? t('secretary.teachersPage.statusActive') : t('secretary.teachersPage.statusSuspended')} />
            <ProfileRow label={t('secretary.teachersPage.profileAddedAt')} value={selected.hired_at || '—'} />
          </ProfilePanel>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={t('secretary.teachersPage.deleteTitle')}
        message={t('secretary.teachersPage.deleteMsg')}
        confirmLabel={t('common.delete')}
        variant="danger"
        onConfirm={async () => {
          try { await deleteStaff(deleteId, 'teacher'); if (selectedId === deleteId) setSelectedId(null); addToast(t('secretary.teachersPage.deleted')); }
          catch (err) { addToast(err.message || t('common.error'), 'error'); }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
