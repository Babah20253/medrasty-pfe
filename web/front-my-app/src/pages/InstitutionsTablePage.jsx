import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import InstitutionsRegistryTable from '../components/InstitutionsRegistryTable';
import ConfirmDialog from '../components/ConfirmDialog';
import { ActiveToggleButton, DeleteIconButton, EditIconButton, RowActions } from '../components/actions/RowActionButtons';
import { SearchIcon } from '../components/icons/NavIcons';

export default function InstitutionsTablePage({
  type,
  title,
  subtitle,
  registryTitle,
  registryDesc,
  emptyMessage: emptyMessageProp,
  showType = false,
}) {
  const { t } = useLanguage();
  const {
    institutions,
    globalSearch,
    deleteInstitution,
    toggleInstitutionActive,
  } = useMedrasty();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [confirmId, setConfirmId] = useState(null);

  const [localType, setLocalType] = useState('');
  const [localSearch, setLocalSearch] = useState('');

  const TYPE_LABEL = {
    school: t('common.school'),
    university: t('common.university'),
  };

  const TYPE_FILTERS = [
    { value: '', label: t('common.all') },
    { value: 'school', label: t('common.school') },
    { value: 'university', label: t('common.university') },
  ];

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
  }, [institutions, type, localType, localSearch, globalSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  const resetFilters = () => { setLocalType(''); setLocalSearch(''); };
  const hasFilter = localType !== '' || localSearch !== '';

  const emptyMessage =
    emptyMessageProp ||
    (showType
      ? t('instTable.emptyAll')
      : type === 'school'
      ? t('instTable.emptySchool')
      : t('instTable.emptyUniversity'));

  const columns = [
    { key: 'code', label: t('instTable.colCode') },
    { key: 'name', label: t('instTable.colInstitution') },
    ...(showType
      ? [
          {
            key: 'type',
            label: t('instTable.colType'),
            render: (r) => (
              <span className={`badge ${r.type === 'school' ? 'badge--school' : 'badge--univ'}`}>
                {TYPE_LABEL[r.type] || r.type}
              </span>
            ),
          },
        ]
      : []),
    { key: 'director', label: t('instTable.colDirector'), render: (r) => r.director_name },
    { key: 'phone', label: t('instTable.colPhone'), render: (r) => `+222 ${r.director_phone}` },
    {
      key: 'status',
      label: t('instTable.colStatus'),
      render: (r) => (
        <span className={`badge ${r.is_active ? 'badge--ok' : 'badge--off'}`}>
          {r.is_active ? t('instTable.active') : t('instTable.inactive')}
        </span>
      ),
    },
    {
      key: 'actions',
      label: t('instTable.colActions'),
      render: (r) => (
        <RowActions>
          <EditIconButton onClick={() => navigate(`/admin/institution/edit/${r.id}`)} />
          <ActiveToggleButton active={r.is_active} onClick={async () => {
            try { await toggleInstitutionActive(r.id); }
            catch (err) { addToast(err?.message || t('instTable.errStatus')); }
          }} />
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
              placeholder={t('instTable.searchPlaceholder')}
            />
          </div>

          {/* Réinitialiser */}
          {hasFilter && (
            <button
              type="button"
              className="btn btn--ghost btn--sm filter-bar__reset"
              onClick={resetFilters}
            >
              {t('common.reset')}
            </button>
          )}
        </div>
      )}

      {showType ? (
        <InstitutionsRegistryTable
          rows={rows}
          emptyMessage={emptyMessage}
          title={registryTitle}
          desc={registryDesc}
          onEdit={(row) => navigate(`/admin/institution/edit/${row.id}`)}
          onDocuments={(id) => navigate(`/admin/institution/${id}/documents`)}
          onToggle={async (id) => {
            try { await toggleInstitutionActive(id); }
            catch (err) { addToast(err?.message || t('instTable.errStatus')); }
          }}
          onDelete={setConfirmId}
        />
      ) : (
        <DataTable columns={columns} rows={rows} emptyMessage={emptyMessage} />
      )}

      <ConfirmDialog
        open={!!confirmId}
        title={t('instTable.deleteTitle')}
        message={t('instTable.deleteMsg')}
        confirmLabel={t('instTable.deleteConfirm')}
        variant="danger"
        onCancel={() => setConfirmId(null)}
        onConfirm={async () => {
          try {
            await deleteInstitution(confirmId);
            addToast(t('instTable.deleted'));
          } catch (err) {
            addToast(err.message || t('instTable.deleteError'), 'error');
          }
          setConfirmId(null);
        }}
      />
    </div>
  );
}
