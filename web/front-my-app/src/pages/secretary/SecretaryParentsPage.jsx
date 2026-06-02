import React, { useMemo, useState } from 'react';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import ProfilePanel, { ProfileRow } from '../../components/secretary/ProfilePanel';
import { DeleteIconButton, EditIconButton } from '../../components/actions/RowActionButtons';
import { normalizePhone } from '../../utils/phone';

const EMPTY = {
  first_name: '',
  last_name: '',
  phone: '',
  email: '',
  address: '',
  student_ids: [],
};

export default function SecretaryParentsPage() {
  const {
    parents,
    students,
    globalSearch,
    addParent,
    updateParent,
    deleteParent,
  } = useSecretary();
  const { addToast } = useToast();

  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const q = globalSearch.trim().toLowerCase();

  const rows = useMemo(() => {
    if (!q) return parents;
    return parents.filter((p) => {
      const hay = `${p.first_name} ${p.last_name} ${p.phone} ${p.email}`.toLowerCase();
      return hay.includes(q);
    });
  }, [parents, q]);

  const selected = parents.find((p) => p.id === selectedId);

  const childNames = (ids) =>
    (ids || [])
      .map((sid) => {
        const s = students.find((x) => x.id === sid);
        return s ? `${s.first_name} ${s.last_name}` : null;
      })
      .filter(Boolean)
      .join(', ') || '—';

  const reset = () => {
    setForm(EMPTY);
    setEditId(null);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.first_name.trim() || !form.phone.trim()) {
      addToast('Prénom et téléphone sont requis.', 'error');
      return;
    }
    if (editId) {
      updateParent(editId, form);
      addToast('Données parent mises à jour.');
    } else {
      addParent(form);
      const linkedCount = students.filter(
        (st) => st.parent_phone && normalizePhone(st.parent_phone) === normalizePhone(form.phone)
      ).length;
      if (linkedCount > 0) {
        addToast(`Parent enregistré et lié à ${linkedCount} élève(s) via le téléphone.`);
      } else {
        addToast('Parent enregistré.');
      }
    }
    reset();
  };

  const columns = [
    {
      key: 'name',
      label: 'Parent / tuteur',
      render: (r) => `${r.first_name} ${r.last_name}`,
    },
    { key: 'phone', label: 'Téléphone' },
    { key: 'email', label: 'Email' },
    {
      key: 'children',
      label: 'Enfants',
      render: (r) => childNames(r.student_ids),
    },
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
                first_name: r.first_name,
                last_name: r.last_name,
                phone: r.phone,
                email: r.email,
                address: r.address,
                student_ids: [...(r.student_ids || [])],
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
        <h1>Gestion des parents</h1>
        <p className="page-header__sub">
          Comptes tuteurs, coordonnées et liaison avec les élèves.
        </p>
      </header>

      <div className="registry-layout">
        <div className="registry-layout__main">
          <GlassCard className="form-card">
            <h2>{editId ? 'Modifier le parent' : 'Nouveau parent / tuteur'}</h2>
            <form className="form-grid" onSubmit={submit}>
              <label className="field">
                <span>Prénom</span>
                <input
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Nom</span>
                <input
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Téléphone</span>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <label className="field field--full">
                <span>Adresse</span>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </label>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary">
                  {editId ? 'Enregistrer' : 'Créer le compte'}
                </button>
                {editId && (
                  <button type="button" className="btn btn--ghost" onClick={reset}>
                    Annuler
                  </button>
                )}
              </div>
            </form>
          </GlassCard>

          <DataTable columns={columns} rows={rows} emptyMessage="Aucun parent enregistré." />
        </div>

        {selected && (
          <ProfilePanel
            title={`Profil — ${selected.first_name} ${selected.last_name}`}
            onClose={() => setSelectedId(null)}
          >
            <ProfileRow label="Téléphone" value={selected.phone} />
            <ProfileRow label="Email" value={selected.email || '—'} />
            <ProfileRow label="Adresse" value={selected.address} />
            <ProfileRow label="Enfants liés" value={childNames(selected.student_ids)} />
          </ProfilePanel>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Supprimer le parent"
        message="Le compte tuteur sera retiré (liens élèves mis à jour)."
        onConfirm={() => {
          deleteParent(deleteId);
          if (selectedId === deleteId) setSelectedId(null);
          addToast('Parent supprimé.');
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
