import React, { useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton, RowActions } from '../../components/actions/RowActionButtons';

const AUDIENCE_LABELS = {
  all: 'Toute l\'école',
  teachers: 'Enseignants',
  students: 'Élèves',
  parents: 'Parents',
};

export default function AnnouncementsPage() {
  const { announcements, addAnnouncement, updateAnnouncement, deleteAnnouncement } = useManager();
  const { addToast } = useToast();

  const [form, setForm] = useState({
    title: '',
    body: '',
    audience: 'all',
    publish: true,
  });
  const [editId, setEditId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) {
      addToast('Titre et contenu requis.', 'error');
      return;
    }
    if (editId) {
      updateAnnouncement(editId, form);
      addToast('Annonce mise à jour.');
      setEditId(null);
    } else {
      addAnnouncement(form);
      addToast(form.publish ? 'Annonce publiée.' : 'Brouillon enregistré.');
    }
    setForm({ title: '', body: '', audience: 'all', publish: true });
  };

  const columns = [
    { key: 'title', label: 'Titre' },
    {
      key: 'audience',
      label: 'Public',
      render: (r) => AUDIENCE_LABELS[r.audience] || r.audience,
    },
    {
      key: 'status',
      label: 'Statut',
      render: (r) => (
        <span className={`status-pill ${r.is_published ? 'status-pill--active' : 'status-pill--inactive'}`}>
          {r.is_published ? 'Publiée' : 'Brouillon'}
        </span>
      ),
    },
    {
      key: 'date',
      label: 'Date',
      render: (r) =>
        r.published_at
          ? new Date(r.published_at).toLocaleDateString('fr-FR')
          : new Date(r.created_at).toLocaleDateString('fr-FR'),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="table-actions">
          <EditIconButton
            onClick={() => {
              setEditId(r.id);
              setForm({
                title: r.title,
                body: r.body,
                audience: r.audience,
                publish: r.is_published,
              });
            }}
          />
          {!r.is_published && (
            <button
              type="button"
              className="btn btn--sm btn--primary"
              onClick={() => {
                updateAnnouncement(r.id, { publish: true });
                addToast('Annonce publiée.');
              }}
            >
              Publier
            </button>
          )}
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Annonces & communication</h1>
        <p className="page-header__sub">
          Publications pour enseignants, élèves et parents — visibles sur leurs tableaux de bord.
        </p>
      </header>

      <GlassCard className="form-card">
        <h2>{editId ? 'Modifier l\'annonce' : 'Nouvelle annonce'}</h2>
        <form onSubmit={submit}>
          <label className="field">
            <span>Titre</span>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="field">
            <span>Message</span>
            <textarea
              rows={4}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
            />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>Destinataires</span>
              <select
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
              >
                {Object.entries(AUDIENCE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field--checkbox">
              <input
                type="checkbox"
                checked={form.publish}
                onChange={(e) => setForm({ ...form, publish: e.target.checked })}
              />
              <span>Publier immédiatement</span>
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary">
              {editId ? 'Enregistrer' : 'Créer'}
            </button>
            {editId && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setEditId(null);
                  setForm({ title: '', body: '', audience: 'all', publish: true });
                }}
              >
                Annuler
              </button>
            )}
          </div>
        </form>
      </GlassCard>

      <DataTable columns={columns} rows={announcements} emptyMessage="Aucune annonce." />

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Supprimer l'annonce"
        message="Cette annonce sera retirée définitivement."
        onConfirm={() => {
          deleteAnnouncement(deleteId);
          addToast('Annonce supprimée.');
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
