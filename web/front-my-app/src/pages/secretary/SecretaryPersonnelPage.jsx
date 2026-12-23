import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { ActiveToggleButton, DeleteIconButton, EditIconButton, RowActions } from '../../components/actions/RowActionButtons';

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

export default function SecretaryPersonnelPage() {
  const { teachers, supervisors, addStaff, toggleStaffActive, deleteStaff, school } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [filterRole, setFilterRole] = useState('all');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const isUniversity = school?.type === 'university';
  const allStaff = useMemo(() => [...teachers, ...supervisors], [teachers, supervisors]);

  const rows = useMemo(() => {
    let list = filterRole === 'all' ? allStaff : allStaff.filter((m) => m.role === filterRole);
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((m) => `${m.name} ${m.phone}`.toLowerCase().includes(q));
    return list;
  }, [allStaff, filterRole, search]);

  const columns = useMemo(() => [
    {
      key: 'photo', label: t('secretary.personnelPage.colPhoto'),
      render: (r) => <StaffAvatar photo={r.profile_photo} name={r.name} />,
    },
    { key: 'name', label: t('secretary.personnelPage.colName') },
    { key: 'phone', label: t('secretary.personnelPage.colPhone') },
    {
      key: 'role', label: t('secretary.personnelPage.colRole'),
      render: (r) => {
        const label = r.role === 'teacher' ? t('secretary.personnelPage.roleTeacher') : r.role === 'supervisor' ? t('secretary.personnelPage.roleSupervisor') : r.role;
        const cls = r.role === 'teacher' ? 'badge--ok' : 'badge--muted';
        return <span className={`badge ${cls}`}>{label}</span>;
      },
    },
    {
      key: 'status', label: t('secretary.personnelPage.colStatus'),
      render: (r) => (
        <span className={`status-pill ${r.is_active ? 'status-pill--active' : 'status-pill--inactive'}`}>
          {r.is_active ? t('secretary.personnelPage.statusActive') : t('secretary.personnelPage.statusSuspended')}
        </span>
      ),
    },
    {
      key: 'actions', label: t('common.actions'),
      render: (r) => (
        <RowActions>
          <EditIconButton onClick={() => navigate(`/secretary/personnel/${r.id}/modifier`)} />
          <ActiveToggleButton
            active={r.is_active}
            onClick={async () => {
              try { await toggleStaffActive(r.id, r.role); addToast(r.is_active ? t('secretary.personnelPage.suspended') : t('secretary.personnelPage.activated')); }
              catch { addToast(t('common.error'), 'error'); }
            }}
          />
          <DeleteIconButton onClick={() => setDeleteTarget({ id: r.id, role: r.role })} />
        </RowActions>
      ),
    },
  ], [t, navigate, toggleStaffActive, addToast]);

  const ROLE_LABELS = {
    all: t('secretary.personnelPage.filterAll'),
    teacher: t('secretary.personnelPage.roleTeacher'),
    supervisor: t('secretary.personnelPage.roleSupervisor'),
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.personnelPage.title')}</h1>
          <p className="page-header__sub">{t('secretary.personnelPage.subtitle')}</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/secretary/personnel/creer')}>
          {t('secretary.personnelPage.addBtn')}
        </button>
      </header>

      <GlassCard style={{ marginBottom: '1rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <input className="search-input" style={{ flex: 1, minWidth: 200 }} type="search" placeholder={t('secretary.personnelPage.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="filter-chips" style={{ margin: 0 }}>
          {['all', 'teacher', 'supervisor'].map((r) => (
            <button key={r} type="button" className={`chip ${filterRole === r ? 'chip--active' : ''}`} onClick={() => setFilterRole(r)}>
              {ROLE_LABELS[r]}
            </button>
          ))}
        </div>
      </GlassCard>

      <DataTable columns={columns} rows={rows} emptyMessage={t('secretary.personnelPage.noData')} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('secretary.personnelPage.deleteTitle')}
        message={t('secretary.personnelPage.deleteMsg')}
        onConfirm={async () => {
          try { await deleteStaff(deleteTarget.id, deleteTarget.role); addToast(t('secretary.personnelPage.deleted')); }
          catch (err) { addToast(err?.message || t('common.error'), 'error'); }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
