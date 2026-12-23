import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton, RowActions } from '../../components/actions/RowActionButtons';

export default function SecretaryClassesPage() {
  const { sections, students, deleteSection, school, formOptions } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isUniversity = school?.type === 'university';
  const [deleteId, setDeleteId] = useState(null);

  const [search, setSearch] = useState('');

  const [filterCycle, setFilterCycle] = useState('');
  const [filterLevel, setFilterLevel] = useState('');

  const [filterDept, setFilterDept] = useState('');
  const [filterSpecialty, setFilterSpecialty] = useState('');
  const [filterLevelUniv, setFilterLevelUniv] = useState('');

  const filteredSpecsForFilter = useMemo(() => {
    const specs = formOptions.specialties || [];
    if (!filterDept) return specs;
    return specs.filter((s) => String(s.department) === filterDept);
  }, [formOptions.specialties, filterDept]);

  const cycleMap = useMemo(() => {
    const m = {};
    (formOptions.cycles || []).forEach((c) => { m[String(c.id ?? c.value)] = c.name; });
    return m;
  }, [formOptions.cycles]);

  const uniqueLevels = useMemo(() => {
    const map = {};
    sections.forEach((s) => {
      if (s.level_id && s.level_name) {
        if (!filterCycle || String(s.cycle_id) === filterCycle) {
          map[s.level_id] = s.level_name;
        }
      }
    });
    return Object.entries(map).map(([id, name]) => ({ id, name }));
  }, [sections, filterCycle]);

  const rows = useMemo(() => {
    let list = sections.map((sec) => ({
      ...sec,
      cycle_name: sec.cycle_name || cycleMap[String(sec.cycle_id)] || '—',
      effectif: students.filter((s) => s.section_id === sec.id).length,
    }));

    if (isUniversity) {
      if (filterDept)      list = list.filter((s) => String(s.department_id) === filterDept);
      if (filterSpecialty) list = list.filter((s) => String(s.specialty_id)  === filterSpecialty);
      if (filterLevelUniv) list = list.filter((s) => String(s.level_id)      === filterLevelUniv);
    } else {
      if (filterCycle) list = list.filter((s) => String(s.cycle_id) === filterCycle);
      if (filterLevel) list = list.filter((s) => String(s.level_id) === filterLevel);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((s) => s.name.toLowerCase().includes(q));
    }

    return list;
  }, [sections, students, isUniversity, filterDept, filterSpecialty, filterLevelUniv, filterCycle, filterLevel, search]);

  const univColumns = useMemo(() => [
    { key: 'name',           label: t('secretary.classesPage.colClass') },
    { key: 'department_name', label: t('secretary.classesPage.colDept'), render: (r) => r.department_name || '—' },
    { key: 'specialty_name',  label: t('secretary.classesPage.colSpecialty'),  render: (r) => r.specialty_name  || '—' },
    { key: 'level_name',      label: t('secretary.classesPage.colLevel'),      render: (r) => r.level_name      || '—' },
    { key: 'effectif',        label: t('secretary.classesPage.colEffectif') },
    {
      key: 'actions', label: t('common.actions'),
      render: (r) => (
        <RowActions>
          <EditIconButton onClick={() => navigate(`/secretary/classes/${r.id}/modifier`)} />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </RowActions>
      ),
    },
  ], [t, navigate]);

  const ecoleColumns = useMemo(() => [
    { key: 'name',       label: t('secretary.classesPage.colClass') },
    { key: 'cycle_name', label: t('secretary.classesPage.colCycle'),   render: (r) => r.cycle_name  || '—' },
    { key: 'level_name', label: t('secretary.classesPage.colLevel'),  render: (r) => r.level_name  || '—' },
    { key: 'effectif',   label: t('secretary.classesPage.colEffectif') },
    { key: 'capacity',   label: t('secretary.classesPage.colCapacity') },
    {
      key: 'actions', label: t('common.actions'),
      render: (r) => (
        <RowActions>
          <EditIconButton onClick={() => navigate(`/secretary/classes/${r.id}/modifier`)} />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </RowActions>
      ),
    },
  ], [t, navigate]);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.classesPage.title')}</h1>
          <p className="page-header__sub">{sections.length} {sections.length > 1 ? t('secretary.classesPage.countPlural') : t('secretary.classesPage.count')}</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/secretary/classes/creer')}>{t('secretary.classesPage.createBtn')}</button>
      </header>

      <GlassCard style={{ marginBottom: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          className="search-input" style={{ flex: 1, minWidth: 180 }}
          type="search"
          placeholder={t('secretary.classesPage.searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {!isUniversity && (
          <>
            <select
              className="search-input" style={{ minWidth: 150 }}
              value={filterCycle}
              onChange={(e) => { setFilterCycle(e.target.value); setFilterLevel(''); }}
            >
              <option value="">{t('secretary.classesPage.allCycles')}</option>
              {(formOptions.cycles || []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              className="search-input" style={{ minWidth: 150 }}
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
            >
              <option value="">{t('secretary.classesPage.allLevels')}</option>
              {uniqueLevels.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </>
        )}

        {isUniversity && (
          <>
            <select
              className="search-input" style={{ minWidth: 180 }}
              value={filterDept}
              onChange={(e) => { setFilterDept(e.target.value); setFilterSpecialty(''); }}
            >
              <option value="">{t('secretary.classesPage.allDepts')}</option>
              {(formOptions.departments || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select
              className="search-input" style={{ minWidth: 180 }}
              value={filterSpecialty}
              onChange={(e) => setFilterSpecialty(e.target.value)}
            >
              <option value="">{t('secretary.classesPage.allSpecialties')}</option>
              {filteredSpecsForFilter.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select
              className="search-input" style={{ minWidth: 160 }}
              value={filterLevelUniv}
              onChange={(e) => setFilterLevelUniv(e.target.value)}
            >
              <option value="">{t('secretary.classesPage.allLevels')}</option>
              {(formOptions.cycleLevels || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </>
        )}
      </GlassCard>

      <DataTable columns={isUniversity ? univColumns : ecoleColumns} rows={rows} emptyMessage={t('secretary.classesPage.noData')} />

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={t('secretary.classesPage.deleteTitle')}
        message={t('secretary.classesPage.deleteMsg')}
        onConfirm={async () => {
          try { await deleteSection(deleteId); addToast(t('secretary.classesPage.deleted')); }
          catch (err) { addToast(err?.message || t('common.error'), 'error'); }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
