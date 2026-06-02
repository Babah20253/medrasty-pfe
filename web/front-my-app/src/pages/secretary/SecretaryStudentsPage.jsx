import React, { useMemo, useState } from 'react';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import ProfilePanel, { ProfileRow } from '../../components/secretary/ProfilePanel';
import { DeleteIconButton, EditIconButton } from '../../components/actions/RowActionButtons';
import { findParentByPhone, mergeParentIdsByPhone } from '../../utils/phone';

const EMPTY = {
  matricule: '',
  first_name: '',
  last_name: '',
  birth_date: '',
  gender: 'M',
  section_id: '',
  parent_phone: '',
  parent_ids: [],
  address: '',
  enrollment_date: new Date().toISOString().slice(0, 10),
};

export default function SecretaryStudentsPage() {
  const {
    students,
    sections,
    parents,
    globalSearch,
    addStudent,
    updateStudent,
    deleteStudent,
  } = useSecretary();
  const { addToast } = useToast();

  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [sectionFilter, setSectionFilter] = useState('all');

  const q = globalSearch.trim().toLowerCase();

  const rows = useMemo(() => {
    return students.filter((s) => {
      if (sectionFilter !== 'all' && s.section_id !== Number(sectionFilter)) return false;
      if (!q) return true;
      const sec = sections.find((x) => x.id === s.section_id)?.name || '';
      const hay = `${s.matricule} ${s.first_name} ${s.last_name} ${sec}`.toLowerCase();
      return hay.includes(q);
    });
  }, [students, sections, sectionFilter, q]);

  const selected = students.find((s) => s.id === selectedId);
  const matchedParent = useMemo(
    () => findParentByPhone(parents, form.parent_phone),
    [parents, form.parent_phone]
  );
  const sectionName = (id) => sections.find((s) => s.id === id)?.name || '—';
  const parentNames = (ids) =>
    (ids || [])
      .map((pid) => {
        const p = parents.find((x) => x.id === pid);
        return p ? `${p.first_name} ${p.last_name}` : null;
      })
      .filter(Boolean)
      .join(', ') || '—';

  const reset = () => {
    setForm({ ...EMPTY, section_id: sections[0]?.id || '' });
    setEditId(null);
  };

  const handleParentPhoneChange = (phone) => {
    setForm((f) => ({
      ...f,
      parent_phone: phone,
      parent_ids: mergeParentIdsByPhone(f.parent_ids, parents, phone),
    }));
  };

  const studentParentPhone = (student) => {
    if (student.parent_phone) return student.parent_phone;
    const linked = (student.parent_ids || [])
      .map((pid) => parents.find((p) => p.id === pid)?.phone)
      .find(Boolean);
    return linked || '';
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.matricule.trim() || !form.first_name.trim() || !form.section_id) {
      addToast('Matricule, prénom et classe sont requis.', 'error');
      return;
    }
    if (editId) {
      updateStudent(editId, form);
      addToast('Dossier élève mis à jour.');
    } else {
      addStudent(form);
      const linked = findParentByPhone(parents, form.parent_phone);
      if (linked) {
        addToast('Élève enregistré et parent lié automatiquement.');
      } else if (form.parent_phone.trim()) {
        addToast('Élève enregistré. Le parent sera lié dès création avec ce numéro.');
      } else {
        addToast('Élève enregistré.');
      }
    }
    reset();
  };

  const columns = [
    { key: 'matricule', label: 'Matricule' },
    {
      key: 'name',
      label: 'Élève',
      render: (r) => `${r.first_name} ${r.last_name}`,
    },
    { key: 'section', label: 'Classe', render: (r) => sectionName(r.section_id) },
    {
      key: 'parents',
      label: 'Parents',
      render: (r) => parentNames(r.parent_ids),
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
                matricule: r.matricule,
                first_name: r.first_name,
                last_name: r.last_name,
                birth_date: r.birth_date,
                gender: r.gender,
                section_id: r.section_id,
                parent_phone: studentParentPhone(r),
                parent_ids: [...(r.parent_ids || [])],
                address: r.address,
                enrollment_date: r.enrollment_date,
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
        <h1>Gestion des élèves</h1>
        <p className="page-header__sub">
          Création, mise à jour et consultation des dossiers élèves.
        </p>
      </header>

      <div className="registry-layout">
        <div className="registry-layout__main">
          <GlassCard className="form-card">
            <h2>{editId ? 'Modifier le dossier' : 'Nouvel élève'}</h2>
            <form className="form-grid" onSubmit={submit}>
              <label className="field">
                <span>Matricule</span>
                <input
                  value={form.matricule}
                  onChange={(e) => setForm({ ...form, matricule: e.target.value })}
                />
              </label>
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
                <span>Classe</span>
                <select
                  value={form.section_id}
                  onChange={(e) => setForm({ ...form, section_id: e.target.value })}
                >
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Téléphone du parent / tuteur</span>
                <input
                  type="tel"
                  value={form.parent_phone}
                  onChange={(e) => handleParentPhoneChange(e.target.value)}
                  placeholder="Ex. 46123456"
                />
                {form.parent_phone.trim() && (
                  <span className="text-muted" style={{ fontSize: '0.8rem', marginTop: '0.35rem', display: 'block' }}>
                    {matchedParent
                      ? `Parent trouvé : ${matchedParent.first_name} ${matchedParent.last_name} — lien automatique.`
                      : 'Aucun parent avec ce numéro. Le lien sera créé lors de la création du parent avec ce téléphone.'}
                  </span>
                )}
              </label>
              <label className="field">
                <span>Date de naissance</span>
                <input
                  type="date"
                  value={form.birth_date}
                  onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Genre</span>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option value="M">Masculin</option>
                  <option value="F">Féminin</option>
                </select>
              </label>
              <label className="field">
                <span>Date d&apos;inscription</span>
                <input
                  type="date"
                  value={form.enrollment_date}
                  onChange={(e) => setForm({ ...form, enrollment_date: e.target.value })}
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
                  {editId ? 'Enregistrer' : 'Créer le dossier'}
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
            <button
              type="button"
              className={`chip ${sectionFilter === 'all' ? 'chip--active' : ''}`}
              onClick={() => setSectionFilter('all')}
            >
              Toutes les classes
            </button>
            {sections.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`chip ${sectionFilter === String(s.id) ? 'chip--active' : ''}`}
                onClick={() => setSectionFilter(String(s.id))}
              >
                {s.name}
              </button>
            ))}
          </div>

          <DataTable columns={columns} rows={rows} emptyMessage="Aucun élève." />
        </div>

        {selected && (
          <ProfilePanel
            title={`Profil — ${selected.first_name} ${selected.last_name}`}
            onClose={() => setSelectedId(null)}
          >
            <ProfileRow label="Matricule" value={selected.matricule} />
            <ProfileRow label="Classe" value={sectionName(selected.section_id)} />
            <ProfileRow label="Naissance" value={selected.birth_date} />
            <ProfileRow label="Genre" value={selected.gender === 'M' ? 'Masculin' : 'Féminin'} />
            <ProfileRow label="Inscription" value={selected.enrollment_date} />
            <ProfileRow label="Adresse" value={selected.address} />
            <ProfileRow label="Parents" value={parentNames(selected.parent_ids)} />
          </ProfilePanel>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Supprimer l'élève"
        message="Le dossier sera définitivement retiré."
        onConfirm={() => {
          deleteStudent(deleteId);
          if (selectedId === deleteId) setSelectedId(null);
          addToast('Dossier supprimé.');
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
