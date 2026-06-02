import React, { useMemo, useState } from 'react';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import ComponentCard from '../components/ComponentCard';
import InstitutionsRegistryTable from '../components/InstitutionsRegistryTable';
import ConfirmDialog from '../components/ConfirmDialog';
import GlassCard from '../components/GlassCard';
import { ActiveToggleButton, DeleteIconButton, EditIconButton, RowActions } from '../components/actions/RowActionButtons';
import { SearchIcon } from '../components/icons/NavIcons';

const TYPE_LABEL = {
  school: 'École',
  university: 'Université',
};

const TYPE_FILTERS = [
  { value: '', label: 'Tous' },
  { value: 'school', label: 'École' },
  { value: 'university', label: 'Université' },
];

export default function InstitutionsTablePage({
  type,
  title,
  subtitle,
  registryTitle,
  registryDesc,
  emptyMessage: emptyMessageProp,
  showType = false,
}) {
  const {
    institutions,
    globalSearch,
    updateInstitution,
    deleteInstitution,
    toggleInstitutionActive,
  } = useMedrasty();
  const { addToast } = useToast();
  const [editId, setEditId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [form, setForm] = useState(null);

  /* Filtres locaux (barre de filtres dédiée) */
  const [localType, setLocalType] = useState('');
  const [localSearch, setLocalSearch] = useState('');

  const rows = useMemo(() => {
    const effectiveType = type || localType;
    const q = (localSearch || globalSearch).toLowerCase().trim();
    return institutions
      .filter((i) => !effectiveType || i.type === effectiveType)
      .filter(
        (i) =>
          !q ||
          i.name.toLowerCase().includes(q) ||
          i.code.toLowerCase().includes(q) ||
          i.director_name.toLowerCase().includes(q) ||
          TYPE_LABEL[i.type]?.toLowerCase().includes(q)
      );
  }, [institutions, type, localType, localSearch, globalSearch]);

  const resetFilters = () => { setLocalType(''); setLocalSearch(''); };
  const hasFilter = localType !== '' || localSearch !== '';

  const startEdit = (row) => {
    setEditId(row.id);
    setForm({
      name: row.name,
      code: row.code,
      address: row.address,
      phone: row.phone,
      director_name: row.director_name,
      director_phone: row.director_phone,
    });
  };

  const saveEdit = () => {
    updateInstitution(editId, form);
    addToast('Institution mise à jour.');
    setEditId(null);
    setForm(null);
  };

  const emptyMessage =
    emptyMessageProp ||
    (showType ? 'Aucune institution trouvée.' : `Aucune ${type === 'school' ? 'école' : 'université'} trouvée.`);

  const columns = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Institution' },
    ...(showType
      ? [
          {
            key: 'type',
            label: 'Type',
            render: (r) => (
              <span className={`badge ${r.type === 'school' ? 'badge--school' : 'badge--univ'}`}>
                {TYPE_LABEL[r.type] || r.type}
              </span>
            ),
          },
        ]
      : []),
    { key: 'director', label: 'Directeur', render: (r) => r.director_name },
    { key: 'phone', label: 'Tél. directeur', render: (r) => `+222 ${r.director_phone}` },
    {
      key: 'status',
      label: 'Statut',
      render: (r) => (
        <span className={`badge ${r.is_active ? 'badge--ok' : 'badge--off'}`}>
          {r.is_active ? 'Actif' : 'Inactif'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <RowActions>
          <EditIconButton onClick={() => startEdit(r)} />
          <ActiveToggleButton active={r.is_active} onClick={() => toggleInstitutionActive(r.id)} />
          <DeleteIconButton onClick={() => setConfirmId(r.id)} />
        </RowActions>
      ),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>{title}</h1>
        {subtitle && <p className="page-header__sub">{subtitle}</p>}
      </header>

      {/* ——— Barre de filtres ——— */}
      {showType && (
        <div className="filter-bar">
          {/* Filtre par type */}
          <div className="filter-bar__type-group">
            {TYPE_FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                className={`filter-bar__type-btn ${localType === value ? 'filter-bar__type-btn--active' : ''}`}
                onClick={() => setLocalType(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Recherche */}
          <div className="filter-bar__search">
            <span className="filter-bar__search-icon" aria-hidden>
              <SearchIcon />
            </span>
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Rechercher une institution..."
            />
          </div>

          {/* Réinitialiser */}
          {hasFilter && (
            <button
              type="button"
              className="btn btn--ghost btn--sm filter-bar__reset"
              onClick={resetFilters}
            >
              Réinitialiser
            </button>
          )}
        </div>
      )}

      {editId && form && (
        <GlassCard className="edit-panel">
          <h2>Modifier l&apos;institution</h2>
          <div className="form-grid">
            <label className="field">
              <span>Nom</span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="field">
              <span>Code</span>
              <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </label>
            <label className="field">
              <span>Adresse</span>
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </label>
            <label className="field">
              <span>Directeur</span>
              <input
                value={form.director_name}
                onChange={(e) => setForm({ ...form, director_name: e.target.value })}
              />
            </label>
          </div>
          <div className="wizard-actions">
            <button type="button" className="btn btn--ghost" onClick={() => setEditId(null)}>
              Annuler
            </button>
            <button type="button" className="btn btn--primary" onClick={saveEdit}>
              Enregistrer
            </button>
          </div>
        </GlassCard>
      )}

      {showType ? (
        <ComponentCard title={registryTitle} desc={registryDesc}>
          <InstitutionsRegistryTable
            rows={rows}
            emptyMessage={emptyMessage}
            onEdit={startEdit}
            onToggle={toggleInstitutionActive}
            onDelete={setConfirmId}
          />
        </ComponentCard>
      ) : (
        <DataTable columns={columns} rows={rows} emptyMessage={emptyMessage} />
      )}

      <ConfirmDialog
        open={!!confirmId}
        title="Supprimer l'institution"
        message="Cette action est irréversible. Confirmer la suppression ?"
        onCancel={() => setConfirmId(null)}
        onConfirm={() => {
          deleteInstitution(confirmId);
          addToast('Institution supprimée.');
          setConfirmId(null);
        }}
      />
    </div>
  );
}
