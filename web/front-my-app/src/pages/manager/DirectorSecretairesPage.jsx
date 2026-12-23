import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useManager } from '../../context/ManagerContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import {
  ActiveToggleButton,
  DeleteIconButton,
  EditIconButton,
  RowActions,
  ViewIconButton,
} from '../../components/actions/RowActionButtons';
import { dateLocale } from '../../i18n/dateLocale';

const BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
function toAbsolute(url) {
  if (!url) return null;
  return url.startsWith('http') ? url : `${BASE}${url}`;
}

function StaffAvatar({ photo, name }) {
  const src = toAbsolute(photo);
  const letter = (name || '?')[0].toUpperCase();
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className="staff-list-avatar staff-list-avatar--photo"
        onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
      />
    );
  }
  return <span className="staff-list-avatar">{letter}</span>;
}

/* ——— Simple detail modal ——— */
function SecretaryDetailModal({ secretary, onClose }) {
  const { t } = useLanguage();
  if (!secretary) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box glass-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-box__header">
          <h3>{t('manager.secretairesPage.detailTitle')}</h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label={t('common.close')}>✕</button>
        </div>
        <div className="modal-box__body">
          <dl className="detail-list">
            <div className="detail-list__row">
              <dt>{t('manager.secretairesPage.detailName')}</dt>
              <dd>{secretary.name || '—'}</dd>
            </div>
            <div className="detail-list__row">
              <dt>{t('manager.secretairesPage.detailPhone')}</dt>
              <dd>{secretary.phone || '—'}</dd>
            </div>
            <div className="detail-list__row">
              <dt>{t('manager.secretairesPage.detailRole')}</dt>
              <dd>{t('manager.secretairesPage.detailRoleValue')}</dd>
            </div>
            <div className="detail-list__row">
              <dt>{t('manager.secretairesPage.detailStatus')}</dt>
              <dd>
                <span className={`status-pill ${secretary.is_active ? 'status-pill--active' : 'status-pill--inactive'}`}>
                  {secretary.is_active ? t('manager.secretairesPage.statusActive') : t('manager.secretairesPage.statusSuspended')}
                </span>
              </dd>
            </div>
            <div className="detail-list__row">
              <dt>{t('manager.secretairesPage.detailHiredAt')}</dt>
              <dd>{secretary.hired_at ? new Date(secretary.hired_at).toLocaleDateString(dateLocale()) : '—'}</dd>
            </div>
          </dl>
        </div>
        <div className="modal-box__footer">
          <button type="button" className="btn btn--ghost" onClick={onClose}>{t('common.close')}</button>
        </div>
      </div>
    </div>
  );
}

/* ——— Edit modal ——— */
function EditSecretaryModal({ secretary, onClose, onSave }) {
  const { t } = useLanguage();
  const [name, setName] = useState(secretary?.name || '');
  const [saving, setSaving] = useState(false);
  const { addToast } = useToast();

  const handleSave = async () => {
    if (!name.trim()) { addToast(t('manager.secretairesPage.errNameRequired'), 'error'); return; }
    setSaving(true);
    try {
      await onSave(secretary.id, { name: name.trim() });
      addToast(t('manager.secretairesPage.toastUpdated'));
      onClose();
    } catch (err) {
      addToast(err?.message || t('manager.secretairesPage.toastUpdateError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box glass-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-box__header">
          <h3>{t('manager.secretairesPage.editTitle')}</h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label={t('common.close')}>✕</button>
        </div>
        <div className="modal-box__body">
          <label className="field">
            <span>{t('manager.secretairesPage.editNameLabel')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </label>
        </div>
        <div className="modal-box__footer">
          <button type="button" className="btn btn--primary" onClick={handleSave} disabled={saving}>
            {saving ? t('manager.secretairesPage.editSaving') : t('manager.secretairesPage.editSaveBtn')}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>{t('manager.secretairesPage.editCancelBtn')}</button>
        </div>
      </div>
    </div>
  );
}

/* ——— Page ——— */
export default function DirectorSecretairesPage() {
  const { staff, updateStaff, toggleStaffActive, deleteStaff } = useManager();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [viewId, setViewId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const secretaries = useMemo(
    () => staff.filter((m) => m.role === 'secretary'),
    [staff]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return secretaries;
    return secretaries.filter((m) =>
      `${m.name} ${m.phone}`.toLowerCase().includes(q)
    );
  }, [secretaries, search]);

  const viewedSecretary = viewId ? secretaries.find((m) => m.id === viewId) : null;
  const editedSecretary = editId ? secretaries.find((m) => m.id === editId) : null;

  const columns = useMemo(() => [
    {
      key: 'photo', label: t('manager.secretairesPage.colPhoto'),
      render: (r) => <StaffAvatar photo={r.profile_photo} name={r.name} />,
    },
    { key: 'name', label: t('manager.secretairesPage.colName') },
    { key: 'phone', label: t('manager.secretairesPage.colPhone') },
    {
      key: 'status',
      label: t('common.status'),
      render: (r) => (
        <span className={`status-pill ${r.is_active ? 'status-pill--active' : 'status-pill--inactive'}`}>
          {r.is_active ? t('manager.secretairesPage.statusActive') : t('manager.secretairesPage.statusSuspended')}
        </span>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) => (
        <RowActions>
          <ViewIconButton onClick={() => setViewId(r.id)} />
          <EditIconButton onClick={() => setEditId(r.id)} />
          <ActiveToggleButton
            active={r.is_active}
            onClick={async () => {
              try {
                await toggleStaffActive(r.id);
                addToast(r.is_active ? t('manager.secretairesPage.toastSuspended') : t('manager.secretairesPage.toastActivated'));
              } catch {
                addToast(t('manager.secretairesPage.toastToggleError'), 'error');
              }
            }}
          />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </RowActions>
      ),
    },
  ], [t, toggleStaffActive, addToast]);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('manager.secretairesPage.title')}</h1>
          <p className="page-header__sub">{t('manager.secretairesPage.subtitle')}</p>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => navigate('/manager/secretaires/creer')}
        >
          {t('manager.secretairesPage.createBtn')}
        </button>
      </header>

      <GlassCard className="form-card" style={{ marginBottom: '1.25rem' }}>
        <input
          className="search-input"
          type="search"
          placeholder={t('manager.secretairesPage.searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </GlassCard>

      <DataTable
        columns={columns}
        rows={rows}
        emptyMessage={search ? t('manager.secretairesPage.noResults') : t('manager.secretairesPage.noSecretaries')}
      />

      {/* Detail modal */}
      {viewedSecretary && (
        <SecretaryDetailModal secretary={viewedSecretary} onClose={() => setViewId(null)} />
      )}

      {/* Edit modal */}
      {editedSecretary && (
        <EditSecretaryModal
          secretary={editedSecretary}
          onClose={() => setEditId(null)}
          onSave={updateStaff}
        />
      )}

      {/* Delete confirm */}
      <ConfirmDialog
        open={Boolean(deleteId)}
        title={t('manager.secretairesPage.deleteTitle')}
        message={t('manager.secretairesPage.deleteMsg')}
        onConfirm={async () => {
          try {
            await deleteStaff(deleteId);
            addToast(t('manager.secretairesPage.toastDeleted'));
          } catch (err) {
            addToast(err?.message || t('manager.secretairesPage.toastDeleteError'), 'error');
          }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
