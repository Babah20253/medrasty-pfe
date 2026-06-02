import React, { useMemo, useState } from 'react';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import ProfilePanel, { ProfileRow } from '../../components/secretary/ProfilePanel';
import SectionSelector, { formatSectionNames } from '../../components/secretary/SectionSelector';
import { DeleteIconButton, EditIconButton } from '../../components/actions/RowActionButtons';

const EMPTY = {
  name: '',
  assignment: '',
  shift: 'Matin',
  phone: '',
  email: '',
  hired_at: new Date().toISOString().slice(0, 10),
  section_ids: [],
};

export default function SecretarySupervisorsPage() {
  const { supervisors, sections, globalSearch, addSupervisor, updateSupervisor, deleteSupervisor } =
    useSecretary();
  const { addToast } = useToast();

  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const q = globalSearch.trim().toLowerCase();

  const rows = useMemo(() => {
    if (!q) return supervisors;
    return supervisors.filter((s) => {
      const hay = `${s.name} ${s.assignment} ${s.shift} ${s.email}`.toLowerCase();
      return hay.includes(q);
    });
  }, [supervisors, q]);

  const selected = supervisors.find((s) => s.id === selectedId);

  const reset = () => {
    setForm(EMPTY);
    setEditId(null);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Le nom est requis.', 'error');
      return;
    }
    if (editId) {
      updateSupervisor(editId, form);
      addToast('Fiche surveillant mise à jour.');
    } else {
      addSupervisor(form);
      addToast('Surveillant ajouté.');
    }
    reset();
  };

  const columns = [
    { key: 'name', label: 'Nom' },
    { key: 'assignment', label: 'Affectation' },
    {
      key: 'sections',
      label: 'Classes',
      render: (r) => formatSectionNames(sections, r.section_ids),
    },
    { key: 'shift', label: 'Créneau' },
    { key: 'phone', label: 'Téléphone' },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="table-actions">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSelectedId(r.id)}>
            Profil
          </button>
          <EditIconButton
            onClick={() => {
              setEditId(r.id);
              setForm({
                name: r.name,
                assignment: r.assignment,
                shift: r.shift,
                phone: r.phone,
                email: r.email,
                hired_at: r.hired_at,
                section_ids: [...(r.section_ids || [])],
              });
            }}
          />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Gestion des surveillants</h1>
        <p className="page-header__sub">
          Création et mise à jour des comptes et données des surveillants.
        </p>
      </header>

      <div className="registry-layout">
        <div className="registry-layout__main">
          <GlassCard className="form-card">
            <h2>{editId ? 'Modifier le surveillant' : 'Nouveau surveillant'}</h2>
            <form className="form-grid" onSubmit={submit}>
              <label className="field">
                <span>Nom complet</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>Affectation / zone</span>
                <input
                  value={form.assignment}
                  onChange={(e) => setForm({ ...form, assignment: e.target.value })}
                  placeholder="Cour principale, Bâtiment B..."
                />
              </label>
              <label className="field">
                <span>Créneau</span>
                <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
                  <option value="Matin">Matin</option>
                  <option value="Après-midi">Après-midi</option>
                  <option value="Journée">Journée complète</option>
                </select>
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
                <span>Date d&apos;embauche</span>
                <input
                  type="date"
                  value={form.hired_at}
                  onChange={(e) => setForm({ ...form, hired_at: e.target.value })}
                />
              </label>
              <SectionSelector
                sections={sections}
                selectedIds={form.section_ids}
                onChange={(section_ids) => setForm({ ...form, section_ids })}
              />
              <div className="form-actions">
                <button type="submit" className="btn btn--primary">
                  {editId ? 'Enregistrer' : 'Ajouter'}
                </button>
                {editId && (
                  <button type="button" className="btn btn--ghost" onClick={reset}>
                    Annuler
                  </button>
                )}
              </div>
            </form>
          </GlassCard>

          <DataTable columns={columns} rows={rows} emptyMessage="Aucun surveillant." />
        </div>

        {selected && (
          <ProfilePanel title={`Profil — ${selected.name}`} onClose={() => setSelectedId(null)}>
            <ProfileRow label="Affectation" value={selected.assignment} />
            <ProfileRow label="Classes" value={formatSectionNames(sections, selected.section_ids)} />
            <ProfileRow label="Créneau" value={selected.shift} />
            <ProfileRow label="Téléphone" value={selected.phone} />
            <ProfileRow label="Email" value={selected.email} />
            <ProfileRow label="Embauche" value={selected.hired_at} />
          </ProfilePanel>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Supprimer le surveillant"
        message="La fiche sera retirée du système."
        onConfirm={() => {
          deleteSupervisor(deleteId);
          if (selectedId === deleteId) setSelectedId(null);
          addToast('Surveillant supprimé.');
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
