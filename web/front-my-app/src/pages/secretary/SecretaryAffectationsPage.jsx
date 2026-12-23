import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, RowActions } from '../../components/actions/RowActionButtons';

export default function SecretaryAffectationsPage() {
  const { assignments, teachers, sections, formOptions, school, deleteAssignment } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isUniversity = school?.type === 'university';
  const [deleteId, setDeleteId] = useState(null);

  /* ——— Filtres école ——— */
  const [filterCycle,   setFilterCycle]   = useState('');
  const [filterLevel,   setFilterLevel]   = useState('');
  const [filterClass,   setFilterClass]   = useState('');

  /* ——— Filtres université ——— */
  const [filterDept,      setFilterDept]      = useState('');
  const [filterSpecialty, setFilterSpecialty] = useState('');
  const [filterLevelUniv, setFilterLevelUniv] = useState('');
  const [filterPeriod,    setFilterPeriod]    = useState('');

  const filteredSpecsForFilter = useMemo(() => {
    const specs = formOptions.specialties || [];
    if (!filterDept) return specs;
    return specs.filter((s) => String(s.department) === filterDept);
  }, [formOptions.specialties, filterDept]);

  const BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
  const toAbsUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http') || url.startsWith('data:')) return url;
    return `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  /* Index pour résoudre les IDs bruts */
  const teacherIndex = useMemo(() => {
    const m = {};
    teachers.forEach((tchr) => { m[tchr.id] = { name: tchr.name || tchr.full_name, photo: tchr.profile_photo || null }; });
    return m;
  }, [teachers]);

  const classIndex = useMemo(() => {
    const m = {};
    sections.forEach((s) => { m[s.id] = s.name; });
    return m;
  }, [sections]);

  const subjectIndex = useMemo(() => {
    const m = {};
    const list = (formOptions.structuredSubjects?.length ? formOptions.structuredSubjects : formOptions.subjects) || [];
    list.forEach((s) => { m[s.id] = s.name; });
    return m;
  }, [formOptions.structuredSubjects, formOptions.subjects]);

  /* Index spécialités depuis formOptions */
  const specialtyIndex = useMemo(() => {
    const m = {};
    (formOptions.specialties || []).forEach((s) => { m[s.id] = s.name; });
    return m;
  }, [formOptions.specialties]);

  /* Niveaux uniques par cycle sélectionné (école) */
  const uniqueLevels = useMemo(() => {
    const map = {};
    sections.forEach((s) => {
      if (s.level_id && s.level_name) {
        if (!filterCycle || String(s.cycle_id) === filterCycle)
          map[s.level_id] = s.level_name;
      }
    });
    return Object.entries(map).map(([id, name]) => ({ id, name }));
  }, [sections, filterCycle]);

  /* Classes filtrées par niveau (école) */
  const filteredClasses = useMemo(() => {
    if (!filterLevel) return sections;
    return sections.filter((s) => String(s.level_id) === filterLevel);
  }, [sections, filterLevel]);

  /* Sections par niveau (université) */
  const classIdsByLevel = useMemo(() => {
    if (!filterLevelUniv) return null;
    return new Set(sections.filter((s) => String(s.level_id) === filterLevelUniv).map((s) => s.id));
  }, [sections, filterLevelUniv]);

  const rows = useMemo(() => {
    let list = assignments.map((a) => {
      const tchr = teacherIndex[a.teacher_id];
      const photo = toAbsUrl(a.teacher_photo || tchr?.photo);
      const name  = tchr?.name || a.teacher_name || `Prof #${a.teacher_id}`;
      return {
        ...a,
        _teacher_name: name,
        _teacher_photo: photo,
        _class:     classIndex[a.class_id]     || a.class_name  || t('ui.fallback.class', { id: a.class_id }),
        _subject:   subjectIndex[a.subject_id] || a.subject_name || t('ui.fallback.subject', { id: a.subject_id }),
        _specialty: a.specialty_name           || (a.specialty_id ? `#${a.specialty_id}` : '—'),
      };
    });

    if (isUniversity) {
      if (filterSpecialty) list = list.filter((a) => String(a.specialty_id) === filterSpecialty);
      if (filterPeriod)    list = list.filter((a) => String(a.period_id)    === filterPeriod);
      if (classIdsByLevel) list = list.filter((a) => classIdsByLevel.has(a.class_id));
    } else {
      if (filterCycle) list = list.filter((a) => {
        const sec = sections.find((s) => s.id === a.class_id);
        return sec && String(sec.cycle_id) === filterCycle;
      });
      if (filterLevel) list = list.filter((a) => {
        const sec = sections.find((s) => s.id === a.class_id);
        return sec && String(sec.level_id) === filterLevel;
      });
      if (filterClass) list = list.filter((a) => String(a.class_id) === filterClass);
    }
    return list;
  }, [assignments, teacherIndex, classIndex, subjectIndex, sections, isUniversity, filterSpecialty, filterPeriod, classIdsByLevel, filterCycle, filterLevel, filterClass]); // eslint-disable-line

  const TeacherCell = ({ r }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      {r._teacher_photo ? (
        <img
          src={r._teacher_photo}
          alt={r._teacher_name}
          style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
      ) : (
        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--color-primary, #465fff)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 600, flexShrink: 0 }}>
          {(r._teacher_name || '?')[0].toUpperCase()}
        </div>
      )}
      <span>{r._teacher_name}</span>
    </div>
  );

  const ecoleColumns = useMemo(() => [
    { key: '_teacher_name',           label: t('secretary.affectationsPage.colTeacher'),  render: (r) => <TeacherCell r={r} /> },
    { key: 'cycle_name',              label: t('secretary.affectationsPage.colCycle') },
    { key: 'cycle_level_name',        label: t('secretary.affectationsPage.colLevel') },
    { key: '_class',                  label: t('secretary.affectationsPage.colClass') },
    { key: 'structured_subject_name', label: t('secretary.affectationsPage.colSubject') },
    {
      key: 'actions', label: t('common.actions'),
      render: (r) => (
        <RowActions>
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </RowActions>
      ),
    },
  ], [t]); // eslint-disable-line

  const univColumns = useMemo(() => [
    { key: '_teacher_name',           label: t('secretary.affectationsPage.colTeacher'),  render: (r) => <TeacherCell r={r} /> },
    { key: 'department_name',         label: t('secretary.affectationsPage.colDept') },
    { key: 'specialty_name',          label: t('secretary.affectationsPage.colSpecialty') },
    { key: 'cycle_name',              label: t('secretary.affectationsPage.colCycle') },
    { key: 'cycle_level_name',        label: t('secretary.affectationsPage.colLevel') },
    { key: '_class',                  label: t('secretary.affectationsPage.colClass') },
    { key: 'structured_subject_name', label: t('secretary.affectationsPage.colSubject') },
    { key: 'period_name',             label: t('secretary.affectationsPage.colPeriod') },
    {
      key: 'actions', label: t('common.actions'),
      render: (r) => (
        <RowActions>
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </RowActions>
      ),
    },
  ], [t]); // eslint-disable-line

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.affectationsPage.title')}</h1>
          <p className="page-header__sub">{assignments.length} {t('secretary.affectationsPage.count')}</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/secretary/affectations/creer')}>
          {t('secretary.affectationsPage.addBtn')}
        </button>
      </header>

      <GlassCard style={{ marginBottom: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {!isUniversity && (
          <>
            <select
              className="search-input" style={{ minWidth: 150 }}
              value={filterCycle}
              onChange={(e) => { setFilterCycle(e.target.value); setFilterLevel(''); setFilterClass(''); }}
            >
              <option value="">{t('secretary.affectationsPage.allCycles')}</option>
              {(formOptions.cycles || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select
              className="search-input" style={{ minWidth: 150 }}
              value={filterLevel}
              onChange={(e) => { setFilterLevel(e.target.value); setFilterClass(''); }}
            >
              <option value="">{t('secretary.affectationsPage.allLevels')}</option>
              {uniqueLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <select
              className="search-input" style={{ minWidth: 160 }}
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
            >
              <option value="">{t('secretary.affectationsPage.allClasses')}</option>
              {filteredClasses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </>
        )}

        {isUniversity && (
          <>
            <select
              className="search-input" style={{ minWidth: 170 }}
              value={filterDept}
              onChange={(e) => { setFilterDept(e.target.value); setFilterSpecialty(''); }}
            >
              <option value="">{t('secretary.affectationsPage.allDepts')}</option>
              {(formOptions.departments || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select
              className="search-input" style={{ minWidth: 170 }}
              value={filterSpecialty}
              onChange={(e) => setFilterSpecialty(e.target.value)}
            >
              <option value="">{t('secretary.affectationsPage.allSpecialties')}</option>
              {filteredSpecsForFilter.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select
              className="search-input" style={{ minWidth: 150 }}
              value={filterLevelUniv}
              onChange={(e) => setFilterLevelUniv(e.target.value)}
            >
              <option value="">{t('secretary.affectationsPage.allLevels')}</option>
              {(formOptions.cycleLevels || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            {(formOptions.periods || []).length > 0 && (
              <select
                className="search-input" style={{ minWidth: 150 }}
                value={filterPeriod}
                onChange={(e) => setFilterPeriod(e.target.value)}
              >
                <option value="">{t('secretary.affectationsPage.allPeriods')}</option>
                {(formOptions.periods || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            )}
          </>
        )}
      </GlassCard>

      <DataTable
        columns={isUniversity ? univColumns : ecoleColumns}
        rows={rows}
        emptyMessage={t('secretary.affectationsPage.noData')}
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={t('secretary.affectationsPage.deleteTitle')}
        message={t('secretary.affectationsPage.deleteMsg')}
        onConfirm={async () => {
          try { await deleteAssignment(deleteId); addToast(t('secretary.affectationsPage.deleted')); }
          catch (err) { addToast(err?.message || t('common.error'), 'error'); }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
