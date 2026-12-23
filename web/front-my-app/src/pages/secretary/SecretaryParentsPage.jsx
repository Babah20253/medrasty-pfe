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

export default function SecretaryParentsPage() {
  const { parents, students, globalSearch, addStaff, updateStaff, deleteStaff } = useSecretary();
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
    const list = parents.map((p) => ({
      ...p,
      _children: students
        .filter((s) => s.parent_ids?.includes(p.id))
        .map((s) => s.full_name)
        .join(', ') || '—',
    }));
    if (!q) return list;
    return list.filter((p) => `${p.full_name} ${p.phone}`.toLowerCase().includes(q));
  }, [parents, students, q]);

  const selected = parents.find((p) => p.id === selectedId);
  const selectedChildren = students.filter((s) => s.parent_ids?.includes(selectedId)).map((s) => s.full_name).join(', ') || '—';

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!createForm.full_name.trim() || !createForm.phone.trim() || createForm.password.length < 6) {
      addToast(t('secretary.parentsPage.requiredFields'), 'error');
      return;
    }
    setSaving(true);
    try {
      await addStaff({ name: createForm.full_name.trim(), phone: createForm.phone.trim(), password: createForm.password, role: 'parent' });
      addToast(t('secretary.parentsPage.added'));
      setCreateForm(EMPTY_CREATE);
    } catch (err) {
      addToast(err.message || t('secretary.parentsPage.addError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (p) => {
    setEditId(p.id);
    setEditForm({ full_name: p.full_name || '', phone: p.phone || '' });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editForm.full_name.trim()) { addToast(t('secretary.parentsPage.nameRequired'), 'error'); return; }
    setSaving(true);
    try {
      await updateStaff(editId, { name: editForm.full_name.trim(), phone: editForm.phone.trim() });
      addToast(t('secretary.parentsPage.updated'));
      setEditId(null);
    } catch (err) {
      addToast(err.message || t('common.error'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const columns = useMemo(() => [
    { key: 'full_name', label: t('secretary.parentsPage.colFullName') },
    { key: 'phone',     label: t('secretary.parentsPage.colPhone') },
    { key: '_children', label: t('secretary.parentsPage.colLinkedStudents') },
    {
      key: 'status', label: t('secretary.parentsPage.colStatus'),
      render: (r) => <span className={`status-pill ${r.is_active ? 'status-pill--active' : 'status-pill--inactive'}`}>{r.is_active ? t('secretary.parentsPage.statusActive') : t('secretary.parentsPage.statusSuspended')}</span>,
    },
    {
      key: 'actions', label: t('common.actions'),
      render: (r) => (
        <div className="table-actions">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSelectedId(r.id)}>{t('secretary.parentsPage.profile')}</button>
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
          <h1>{t('secretary.parentsPage.title')}</h1>
          <p className="page-header__sub">{parents.length} {t('secretary.parentsPage.count')}</p>
        </div>
      </header>

      <div className="registry-layout">
        <div className="registry-layout__main">

          {!editId && (
            <GlassCard className="form-card">
              <h2>{t('secretary.parentsPage.newParent')}</h2>
              <form className="form-grid" onSubmit={handleCreate}>
                <label className="field">
                  <span>{t('secretary.parentsPage.fullName')}</span>
                  <input value={createForm.full_name} onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })} />
                </label>
                <label className="field">
                  <span>{t('secretary.parentsPage.phone')}</span>
                  <input type="tel" value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} />
                </label>
                <label className="field">
                  <span>{t('secretary.parentsPage.password')}</span>
                  <input type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} placeholder={t('secretary.parentsPage.passwordPlaceholder')} />
                </label>
                <div className="form-actions">
                  <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('secretary.parentsPage.adding') : t('secretary.parentsPage.createBtn')}</button>
                </div>
              </form>
            </GlassCard>
          )}

          {editId && (
            <GlassCard className="form-card">
              <h2>{t('secretary.parentsPage.editParent')}</h2>
              <form className="form-grid" onSubmit={handleUpdate}>
                <label className="field">
                  <span>{t('secretary.parentsPage.fullName')}</span>
                  <input value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} autoFocus />
                </label>
                <label className="field">
                  <span>{t('secretary.parentsPage.phone')}</span>
                  <input type="tel" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                </label>
                <div className="form-actions">
                  <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('secretary.parentsPage.saving') : t('secretary.parentsPage.saveBtn')}</button>
                  <button type="button" className="btn btn--ghost" onClick={() => setEditId(null)} disabled={saving}>{t('common.cancel')}</button>
                </div>
              </form>
            </GlassCard>
          )}

          <DataTable columns={columns} rows={rows} emptyMessage={t('secretary.parentsPage.noData')} />
        </div>

        {selected && (
          <ProfilePanel title={`${t('secretary.parentsPage.profile')} — ${selected.full_name}`} onClose={() => setSelectedId(null)}>
            <ProfileRow label={t('secretary.parentsPage.profilePhone')} value={selected.phone} />
            <ProfileRow label={t('secretary.parentsPage.profileStatus')} value={selected.is_active ? t('secretary.parentsPage.statusActive') : t('secretary.parentsPage.statusSuspended')} />
            <ProfileRow label={t('secretary.parentsPage.profileLinkedStudents')} value={selectedChildren} />
          </ProfilePanel>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={t('secretary.parentsPage.deleteTitle')}
        message={t('secretary.parentsPage.deleteMsg')}
        confirmLabel={t('common.delete')}
        variant="danger"
        onConfirm={async () => {
          try { await deleteStaff(deleteId, 'parent'); if (selectedId === deleteId) setSelectedId(null); addToast(t('secretary.parentsPage.deleted')); }
          catch (err) { addToast(err.message || t('common.error'), 'error'); }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
