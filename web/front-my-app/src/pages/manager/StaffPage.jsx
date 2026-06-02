import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import {
  ActiveToggleButton,
  DeleteIconButton,
  EditIconButton,
  RowActions,
} from '../../components/actions/RowActionButtons';

const ROLE_LABELS = {
  teacher: 'Enseignant',
  supervisor: 'Surveillant',
  secretary: 'Secrétaire',
};

export default function StaffPage() {
  const { staff, globalSearch, addStaff, updateStaff, toggleStaffActive, deleteStaff } = useManager();
  const { addToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    role: 'teacher',
    subject: '',
    phone: '',
    email: '',
    rating: 4,
    hired_at: '',
  });
  const [editId, setEditId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [filterRole, setFilterRole] = useState('all');

  const q = globalSearch.trim().toLowerCase();

  const rows = useMemo(() => {
    return staff.filter((m) => {
      if (filterRole !== 'all' && m.role !== filterRole) return false;
      if (!q) return true;
      const hay = `${m.name} ${m.subject} ${m.email} ${ROLE_LABELS[m.role]}`.toLowerCase();
      return hay.includes(q);
    });
  }, [staff, filterRole, q]);

  const reset = () => {
    setForm({
      name: '',
      role: 'teacher',
      subject: '',
      phone: '',
      email: '',
      rating: 4,
      hired_at: new Date().toISOString().slice(0, 10),
    });
    setEditId(null);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Le nom est requis.', 'error');
      return;
    }
    if (editId) {
      updateStaff(editId, form);
      addToast('Fiche personnel mise à jour.');
    } else {
      addStaff(form);
      addToast('Membre du personnel ajouté.');
    }
    reset();
  };

  const columns = [
    { key: 'name', label: 'Nom' },
    { key: 'role', label: 'Rôle', render: (r) => ROLE_LABELS[r.role] || r.role },
    { key: 'subject', label: 'Fonction / matière' },
    {
      key: 'rating',
      label: 'Évaluation',
      render: (r) => (
        <span className={`rating-badge ${r.rating >= 4 ? 'rating-badge--good' : ''}`}>
          {r.rating} / 5
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Statut',
      render: (r) => (
        <span className={`status-pill ${r.is_active ? 'status-pill--active' : 'status-pill--inactive'}`}>
          {r.is_active ? 'Actif' : 'Suspendu'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <RowActions className="table-actions">
          <EditIconButton
            onClick={() => {
              setEditId(r.id);
              setForm({
                name: r.name,
                role: r.role,
                subject: r.subject,
                phone: r.phone,
                email: r.email,
                rating: r.rating,
                hired_at: r.hired_at,
              });
            }}
          />
          <ActiveToggleButton active={r.is_active} onClick={() => toggleStaffActive(r.id)} />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </RowActions>
      ),
    },
  ];

  const avgRating =
    staff.length > 0 ? (staff.reduce((a, m) => a + m.rating, 0) / staff.length).toFixed(1) : '—';

  return (
    <div className="page">
      <header className="page-header">
        <h1>Gestion du personnel</h1>
        <p className="page-header__sub">
          Supervision, évaluation et recrutement des enseignants, surveillants et secrétaires.
        </p>
      </header>

      <div className="stat-tiles stat-tiles--inline">
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">Effectif total</span>
          <strong className="stat-tile__value">{staff.length}</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">Note moyenne</span>
          <strong className="stat-tile__value">{avgRating}</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">Comptes suspendus</span>
          <strong className="stat-tile__value">{staff.filter((m) => !m.is_active).length}</strong>
        </div>
      </div>

      <GlassCard className="form-card">
        <h2>{editId ? 'Modifier un membre' : 'Recruter / ajouter'}</h2>
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>Nom complet</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="field">
            <span>Rôle</span>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="teacher">Enseignant</option>
              <option value="supervisor">Surveillant</option>
              <option value="secretary">Secrétaire</option>
            </select>
          </label>
          <label className="field">
            <span>Matière / fonction</span>
            <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </label>
          <label className="field">
            <span>Téléphone</span>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </label>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Évaluation (1-5)</span>
            <input
              type="number"
              min="1"
              max="5"
              step="0.1"
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: e.target.value })}
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary">
              Enregistrer
            </button>
            {editId && (
              <button type="button" className="btn btn--ghost" onClick={reset}>
                Annuler
              </button>
            )}
          </div>
        </form>
      </GlassCard>

      <div className="filter-chips">
        {['all', 'teacher', 'supervisor', 'secretary'].map((r) => (
          <button
            key={r}
            type="button"
            className={`chip ${filterRole === r ? 'chip--active' : ''}`}
            onClick={() => setFilterRole(r)}
          >
            {r === 'all' ? 'Tous' : ROLE_LABELS[r]}
          </button>
        ))}
      </div>

      <DataTable columns={columns} rows={rows} emptyMessage="Aucun personnel." />

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Supprimer ce compte"
        message="Le membre sera retiré du système."
        onConfirm={() => {
          deleteStaff(deleteId);
          addToast('Compte supprimé.');
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
