import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet, apiPost, downloadPdf } from '../../utils/api';
import { normalizeStudent } from '../../utils/normalize';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton, DocsIconButton, RowActions } from '../../components/actions/RowActionButtons';

const CYCLE_KEYWORDS = {
  primary:     ['primaire', 'primary', 'fondamental'],
  college:     ['collège', 'college', 'moyen'],
  high_school: ['lycée', 'lycee', 'secondaire', 'high'],
};
function findCycleId(cycles, schoolCycle) {
  if (!schoolCycle || !cycles.length) return '';
  const keywords = CYCLE_KEYWORDS[schoolCycle] || [schoolCycle];
  const found = cycles.find((c) => keywords.some((kw) => (c.name || '').toLowerCase().includes(kw)));
  return found?.id ? String(found.id) : '';
}

/* ——— Avatar ——— */
const AVATAR_S = { width: 36, height: 36, borderRadius: '50%', flexShrink: 0 };

function StudentAvatar({ src, name }) {
  const [broken, setBroken] = useState(false);
  const initial = (name || '?')[0].toUpperCase();
  if (src && !broken) {
    return <img src={src} alt={name} style={{ ...AVATAR_S, objectFit: 'cover', display: 'block' }} onError={() => setBroken(true)} />;
  }
  return (
    <div style={{ ...AVATAR_S, background: 'var(--color-primary,#3b82f6)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 600 }}>
      {initial}
    </div>
  );
}

const photoCol = {
  key: 'photo', label: '',
  render: (r) => <StudentAvatar src={r.profile_photo} name={r.full_name} />,
};

/* ——— Parent avatar ——— */
function ParentAvatar({ src, name }) {
  const [broken, setBroken] = useState(false);
  const initial = (name || '?')[0].toUpperCase();
  const base = { width: 64, height: 64, borderRadius: '50%', flexShrink: 0 };
  if (src && !broken) {
    return <img src={src} alt={name} style={{ ...base, objectFit: 'cover', display: 'block' }} onError={() => setBroken(true)} />;
  }
  return (
    <div style={{ ...base, background: 'var(--color-primary,#3b82f6)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700 }}>
      {initial}
    </div>
  );
}

/* ——— Parent card modal ——— */
function ParentCard({ student, onClose, onDeleted, t }) {
  const [parent, setParent]         = useState(null);  // { userId, name, phone, photo }
  const [fetching, setFetching]     = useState(true);
  const [confirmDel, setConfirmDel] = useState(false);
  const [deleting, setDeleting]     = useState(false);

  useEffect(() => {
    if (!student) return;
    let cancelled = false;

    const load = async () => {
      setFetching(true);
      try {
        // Étape 1 : récupérer parent_user_id + phone via le détail élève
        let userId    = student.parent_user_id;
        let name      = student.parent_full_name || '';
        let phone     = student.parent_phone     || '';

        if (!userId || !phone) {
          const detail = await apiGet(`/api/academics/students/${student.id}/`);
          userId = detail.parent_user_id || userId;
          name   = detail.parent_full_name || name;
          phone  = detail.parent_phone    || phone;
        }

        // Étape 2 : récupérer la photo via le profil utilisateur
        let photo = null;
        if (userId) {
          try {
            const userProfile = await apiGet(`/api/accounts/users/${userId}/`);
            photo = userProfile.profile_photo || userProfile.avatar || null;
            name  = userProfile.full_name || name;
            phone = userProfile.phone     || phone;
          } catch { /* photo non critique */ }
        }

        if (!cancelled) setParent({ userId, name, phone, photo });
      } catch {
        if (!cancelled) setParent({ userId: null, name: student.parent_full_name || '', phone: student.parent_phone || '', photo: null });
      } finally {
        if (!cancelled) setFetching(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [student?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = async () => {
    if (!parent?.userId) return;
    setDeleting(true);
    try {
      await apiPost(`/api/accounts/users/${parent.userId}/delete/`, {});
      onDeleted(student.id);
      onClose();
    } catch (err) {
      alert(err?.message || t('secretary.elevesPage.parentCardDeleteError'));
    } finally {
      setDeleting(false);
      setConfirmDel(false);
    }
  };

  if (!student) return null;

  return (
    <>
      <div
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      >
        <div style={{ background: 'var(--color-surface,#fff)', borderRadius: 12, padding: '1.5rem', width: 340, boxShadow: '0 8px 32px rgba(0,0,0,0.18)' }}>

          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>{t('secretary.elevesPage.parentCardTitle')}</h3>
            <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: 'var(--color-muted)' }}>×</button>
          </div>
          <p style={{ margin: '0 0 1.25rem', fontSize: '0.82rem', color: 'var(--color-muted)' }}>{student.full_name}</p>

          {fetching ? (
            <p style={{ textAlign: 'center', color: 'var(--color-muted)', padding: '1.5rem 0' }}>…</p>
          ) : !parent?.name && !parent?.userId ? (
            <p style={{ color: 'var(--color-muted)' }}>{t('secretary.elevesPage.parentCardNoParent')}</p>
          ) : (
            <>
              {/* Photo + infos */}
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.25rem' }}>
                <ParentAvatar src={parent.photo} name={parent.name} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <span style={{ fontWeight: 600, fontSize: '1rem' }}>{parent.name || '—'}</span>
                  <span style={{ color: 'var(--color-muted)', fontSize: '0.9rem' }}>
                    📞 {parent.phone || '—'}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn--ghost" onClick={onClose}>{t('common.cancel')}</button>
                {parent.userId && (
                  <button type="button" className="btn btn--danger" onClick={() => setConfirmDel(true)} disabled={deleting}>
                    {deleting ? '…' : t('common.delete')}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDel}
        title={t('secretary.elevesPage.parentCardDeleteTitle')}
        message={t('secretary.elevesPage.parentCardDeleteMsg')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(false)}
      />
    </>
  );
}

const FILTER_KEY = 'secretary_eleves_filters';
const loadSaved = () => { try { return JSON.parse(localStorage.getItem(FILTER_KEY)) || {}; } catch { return {}; } };

/* ——— Page ——— */
export default function SecretaryElevesPage() {
  const { sections, parents, school, deleteStudent, formOptions, academicYear, secretaryScope } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const isUniversity = school?.type === 'university';
  const isSpecialized = secretaryScope && !secretaryScope.is_general;

  /* — Search — */
  const [search, setSearch]               = useState(() => loadSaved().search      || '');
  const [debouncedSearch, setDebounced]   = useState(() => loadSaved().search      || '');

  /* — School filters — */
  const [schoolCycles,  setSchoolCycles]  = useState([]);
  const [filterCycle,   setFilterCycle]   = useState(() => loadSaved().filterCycle   || '');
  const [filterCycleId, setFilterCycleId] = useState(() => loadSaved().filterCycleId || '');
  const [schoolLevels,  setSchoolLevels]  = useState([]);
  const [filterLevel,   setFilterLevel]   = useState(() => loadSaved().filterLevel   || '');
  const [schoolClasses, setSchoolClasses] = useState([]);
  const [filterClass,   setFilterClass]   = useState(() => loadSaved().filterClass   || '');

  /* — University filters — */
  const [filterDept,       setFilterDept]       = useState(() => loadSaved().filterDept       || '');
  const [filterSpecialty,  setFilterSpecialty]  = useState(() => loadSaved().filterSpecialty  || '');
  const [filterCycleLevel, setFilterCycleLevel] = useState(() => loadSaved().filterCycleLevel || '');
  const [filterUniClass,   setFilterUniClass]   = useState(() => loadSaved().filterUniClass   || '');

  /* — Period selector for PDF download — */
  const [filterPeriod, setFilterPeriod] = useState('');
  const [downloadingIds, setDownloadingIds] = useState(new Set());

  /* — Results — */
  const [rows,    setRows]    = useState([]);
  const [total,   setTotal]   = useState(0);
  const [loading, setLoading] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [parentCardStudent, setParentCardStudent] = useState(null);

  /* — Persist filters in localStorage — */
  useEffect(() => {
    localStorage.setItem(FILTER_KEY, JSON.stringify({
      search, filterCycle, filterCycleId, filterLevel, filterClass,
      filterDept, filterSpecialty, filterCycleLevel, filterUniClass,
    }));
  }, [search, filterCycle, filterCycleId, filterLevel, filterClass, filterDept, filterSpecialty, filterCycleLevel, filterUniClass]);

  /* — Parent fallback index — */
  const parentIndex = useMemo(() => {
    const m = {};
    parents.forEach((p) => { m[p.id] = p.full_name || p.phone; });
    return m;
  }, [parents]);

  /* — Debounce search — */
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  /* — School: load cycles once — */
  useEffect(() => {
    if (isUniversity) return;
    apiGet('/api/academics/students/form-options/').then((d) => setSchoolCycles(d?.cycles || [])).catch(() => {});
  }, [isUniversity]);

  /* — Auto-lock cycle for specialized school secretary — */
  useEffect(() => {
    if (isUniversity || !isSpecialized || !secretaryScope?.school_cycle || !schoolCycles.length) return;
    const cycleId = findCycleId(schoolCycles, secretaryScope.school_cycle);
    if (cycleId && cycleId !== filterCycleId) {
      handleCycleChange(cycleId);
    }
  }, [schoolCycles, isSpecialized, isUniversity]); // eslint-disable-line react-hooks/exhaustive-deps

  /* — Auto-lock dept/specialty for specialized university secretary — */
  useEffect(() => {
    if (!isUniversity || !isSpecialized) return;
    if (secretaryScope?.department_id && !filterDept) {
      setFilterDept(String(secretaryScope.department_id));
      setFilterSpecialty('');
      setFilterUniClass('');
    }
    if (secretaryScope?.specialty_id && !filterSpecialty) {
      setFilterSpecialty(String(secretaryScope.specialty_id));
      setFilterUniClass('');
    }
  }, [isUniversity, isSpecialized]); // eslint-disable-line react-hooks/exhaustive-deps

  /* — School: load levels when cycle changes — */
  useEffect(() => {
    if (isUniversity || !filterCycleId) { setSchoolLevels([]); return; }
    apiGet(`/api/academics/students/form-options/?cycle_id=${filterCycleId}`)
      .then((d) => setSchoolLevels(d?.cycle_levels || [])).catch(() => {});
  }, [filterCycleId, isUniversity]);

  /* — School: load classes when level changes — */
  useEffect(() => {
    if (isUniversity || !filterCycleId || !filterLevel) { setSchoolClasses([]); return; }
    apiGet(`/api/academics/students/form-options/?cycle_id=${filterCycleId}&cycle_level_id=${filterLevel}`)
      .then((d) => setSchoolClasses(d?.classes || [])).catch(() => {});
  }, [filterCycleId, filterLevel, isUniversity]);

  /* — Cycles visibles (filtrés par périmètre si secrétaire spécialisé) — */
  const visibleCycles = useMemo(() => {
    if (!isSpecialized || !secretaryScope?.school_cycle) return schoolCycles;
    const cycleId = findCycleId(schoolCycles, secretaryScope.school_cycle);
    return cycleId ? schoolCycles.filter((c) => String(c.id) === cycleId) : schoolCycles;
  }, [schoolCycles, isSpecialized, secretaryScope]);

  /* — Départements visibles — */
  const visibleDepartments = useMemo(() => {
    if (!isSpecialized || !secretaryScope?.department_id) return formOptions.departments || [];
    return (formOptions.departments || []).filter((d) => String(d.id) === String(secretaryScope.department_id));
  }, [formOptions.departments, isSpecialized, secretaryScope]);

  /* — University computed lists — */
  const filteredSpecialties = useMemo(() => {
    let specs = formOptions.specialties || [];
    if (isSpecialized && secretaryScope?.specialty_id)
      return specs.filter((s) => String(s.id) === String(secretaryScope.specialty_id));
    if (!filterDept) return specs;
    return specs.filter((s) => String(s.department) === String(filterDept));
  }, [formOptions.specialties, filterDept, isSpecialized, secretaryScope]);

  const filteredUniClasses = useMemo(() => {
    if (!filterCycleLevel) return sections;
    return sections.filter((s) => String(s.level_id) === String(filterCycleLevel));
  }, [sections, filterCycleLevel]);

  /* — Detect active filter — */
  /* Pour un secrétaire spécialisé, le backend filtre par scope automatiquement
     donc on fetch toujours sans exiger qu'un filtre UI soit sélectionné */
  const hasFilter = isSpecialized || !!(
    debouncedSearch ||
    filterCycle || filterLevel || filterClass ||
    filterDept || filterSpecialty || filterCycleLevel || filterUniClass
  );

  /* — Fetch students from API — */
  useEffect(() => {
    if (!hasFilter) { setRows([]); setTotal(0); setLoading(false); return; }

    setLoading(true);
    const p = new URLSearchParams();
    if (debouncedSearch) p.set('search', debouncedSearch);

    if (isUniversity) {
      const dept = filterDept || (isSpecialized && secretaryScope?.department_id ? String(secretaryScope.department_id) : '');
      const spec = filterSpecialty || (isSpecialized && secretaryScope?.specialty_id ? String(secretaryScope.specialty_id) : '');
      if (dept)             p.set('department_id',   dept);
      if (spec)             p.set('specialty_id',    spec);
      if (filterCycleLevel) p.set('cycle_level_id',  filterCycleLevel);
      if (filterUniClass)   p.set('class_id',        filterUniClass);
    } else {
      if (filterClass)      p.set('class_id',        filterClass);
      else if (filterLevel) p.set('level_id',        filterLevel);
      else if (filterCycle) p.set('school_cycle',    filterCycle);
      else if (isSpecialized && secretaryScope?.school_cycle)
        p.set('school_cycle', secretaryScope.school_cycle);
    }

    let cancelled = false;
    apiGet(`/api/academics/students/?${p.toString()}`).then((data) => {
      if (cancelled) return;
      const results = Array.isArray(data) ? data : (data?.results ?? []);
      const normalized = results.map(normalizeStudent);
      normalized.sort((a, b) => (a.call_number ?? Infinity) - (b.call_number ?? Infinity));
      setRows(normalized);
      setTotal(typeof data?.count === 'number' ? data.count : results.length);
    }).catch(() => {
      if (!cancelled) addToast(t('secretary.elevesPage.loadError'), 'error');
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [hasFilter, debouncedSearch, isUniversity, filterCycle, filterLevel, filterClass, filterDept, filterSpecialty, filterCycleLevel, filterUniClass]); // eslint-disable-line react-hooks/exhaustive-deps

  /* — Handlers — */
  const handleCycleChange = (cycleId) => {
    const cycle = schoolCycles.find((c) => String(c.id) === String(cycleId));
    setFilterCycleId(cycleId);
    setFilterCycle(cycle?.school_cycle || cycle?.slug || cycleId || '');
    setFilterLevel('');
    setFilterClass('');
  };

  const handleDelete = async () => {
    const id = deleteId;
    setDeleteId(null);
    try {
      await deleteStudent(id);
      setRows((prev) => prev.filter((r) => r.id !== id));
      addToast(isUniversity ? t('secretary.elevesPage.deletedUniv') : t('secretary.elevesPage.deletedSchool'));
    } catch (err) {
      addToast(err?.message || t('common.error'), 'error');
    }
  };

  /* — PDF download — */
  const handleDownloadReleve = async (student) => {
    if (!filterPeriod) { addToast(t('secretary.elevesPage.selectPeriodFirst'), 'error'); return; }
    setDownloadingIds((prev) => new Set([...prev, student.id]));
    try {
      const endpoint = isUniversity
        ? `/api/operations/grades/student/${student.id}/university-report-card/pdf/`
        : `/api/operations/grades/student/${student.id}/report-card/pdf/`;
      await downloadPdf(
        `${endpoint}?academic_year_id=${academicYear?.id}&period_id=${filterPeriod}`,
        `releve_${student.matricule || student.id}_p${filterPeriod}.pdf`
      );
    } catch (e) {
      if (e.status === 404) addToast(t('secretary.elevesPage.releveNotAvailable'), 'error');
      else if (e.status === 403) addToast(t('secretary.elevesPage.releveAccessDenied'), 'error');
      else addToast(e.message || t('common.error'), 'error');
    } finally {
      setDownloadingIds((prev) => { const s = new Set(prev); s.delete(student.id); return s; });
    }
  };

  /* — Status helpers — */
  const STATUS_LABELS = {
    active:      t('secretary.elevesPage.statusActive'),
    transferred: t('secretary.elevesPage.statusTransferred'),
    graduated:   t('secretary.elevesPage.statusGraduated'),
  };
  const STATUS_CLASS = { active: 'status-pill--active', transferred: 'status-pill--warning', graduated: 'status-pill--inactive' };

  /* — Columns — */
  const ecoleColumns = useMemo(() => [
    photoCol,
    { key: 'call_number', label: t('secretary.elevesPage.colCallNumber'), render: (r) => r.call_number || '—' },
    { key: 'full_name',   label: t('secretary.elevesPage.colFullName') },
    { key: 'class',       label: t('secretary.elevesPage.colClass'),      render: (r) => r.class_name || '—' },
    { key: 'parent',      label: t('secretary.elevesPage.colParent'),     render: (r) => r.parent_full_name || (r.parent_ids?.[0] ? (parentIndex[r.parent_ids[0]] || '—') : '—') },
    { key: 'status',      label: t('secretary.elevesPage.colStatus'),     render: (r) => <span className={`status-pill ${STATUS_CLASS[r.status] || 'status-pill--active'}`}>{STATUS_LABELS[r.status] || STATUS_LABELS.active}</span> },
    {
      key: 'actions', label: t('common.actions'),
      render: (r) => (
        <RowActions>
          {(r.parent_full_name || r.parent_ids?.length > 0) && (
            <button type="button" className="btn-icon" title={t('secretary.elevesPage.parentCardTitle')} onClick={(e) => { e.stopPropagation(); setParentCardStudent(r); }}>
              <img src="/images/logo/ICONE-PARENTLISTE.gif" alt="parent" style={{ width: 28, height: 28, objectFit: 'contain' }} />
            </button>
          )}
          <button type="button" className="btn-icon" title={t('secretary.elevesPage.releveBtn')}
            disabled={downloadingIds.has(r.id)}
            style={{ opacity: downloadingIds.has(r.id) ? 0.45 : 1 }}
            onClick={(e) => { e.stopPropagation(); handleDownloadReleve(r); }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
              <line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 18 15 15"/>
            </svg>
          </button>
          <button type="button" className="btn-icon" title={t('secretary.elevesDocumentsPage.docsBtn')} onClick={(e) => { e.stopPropagation(); navigate(`/secretary/eleves/${r.id}/documents`); }}>
            <img src="/images/logo/ICONE-DOCLISTE.gif" alt="docs" style={{ width: 28, height: 28, objectFit: 'contain' }} />
          </button>
          <button type="button" className="btn-icon" title={t('institutions.edit')} onClick={(e) => { e.stopPropagation(); navigate(`/secretary/eleves/${r.id}/modifier`); }}>
            <img src="/images/logo/ICONE-MODIFYLISTE.gif" alt="modifier" style={{ width: 28, height: 28, objectFit: 'contain' }} />
          </button>
          <button type="button" className="btn-icon" title={t('institutions.delete')} onClick={(e) => { e.stopPropagation(); setDeleteId(r.id); }}>
            <img src="/images/logo/ICONE-DELETELISTE.gif" alt="supprimer" style={{ width: 28, height: 28, objectFit: 'contain' }} />
          </button>
        </RowActions>
      ),
    },
  ], [t, parentIndex, navigate, downloadingIds]); // eslint-disable-line react-hooks/exhaustive-deps

  const univColumns = useMemo(() => [
    photoCol,
    { key: 'full_name', label: t('secretary.elevesPage.colFullName') },
    { key: 'matricule', label: t('secretary.elevesPage.colMatricule'),  render: (r) => r.matricule || '—' },
    { key: 'class',     label: t('secretary.elevesPage.colClass'),      render: (r) => r.class_name || '—' },
    { key: 'specialty', label: t('secretary.elevesPage.colSpecialty'),  render: (r) => r.specialty_name || '—' },
    { key: 'status',    label: t('secretary.elevesPage.colStatus'),     render: (r) => <span className={`status-pill ${STATUS_CLASS[r.status] || 'status-pill--active'}`}>{STATUS_LABELS[r.status] || STATUS_LABELS.active}</span> },
    {
      key: 'actions', label: t('common.actions'),
      render: (r) => (
        <RowActions>
          <button type="button" className="btn-icon" title={t('secretary.elevesPage.releveBtn')}
            disabled={downloadingIds.has(r.id)}
            style={{ opacity: downloadingIds.has(r.id) ? 0.45 : 1 }}
            onClick={() => handleDownloadReleve(r)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
              <line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 18 15 15"/>
            </svg>
          </button>
          <DocsIconButton onClick={() => navigate(`/secretary/eleves/${r.id}/documents`)} label={t('secretary.elevesDocumentsPage.docsBtn')} />
          <EditIconButton onClick={() => navigate(`/secretary/eleves/${r.id}/modifier`)} />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </RowActions>
      ),
    },
  ], [t, navigate, downloadingIds]); // eslint-disable-line react-hooks/exhaustive-deps

  /* — UI — */
  const chooseOpt = t('secretary.elevesPage.chooseOption') || '-- Choisir --';

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{isUniversity ? t('secretary.elevesPage.titleUniv') : t('secretary.elevesPage.titleSchool')}</h1>
          {hasFilter && <p className="page-header__sub">{total} {isUniversity ? t('secretary.elevesPage.countUniv') : t('secretary.elevesPage.countSchool')}</p>}
        </div>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/secretary/eleves/creer')}>
          {t('secretary.elevesPage.enrollBtn')}
        </button>
      </header>

      {/* ——— Filter bar ——— */}
      <GlassCard style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          className="search-input" style={{ flex: 1, minWidth: 200 }}
          type="search"
          placeholder={isUniversity ? t('secretary.elevesPage.searchUniv') : t('secretary.elevesPage.searchSchool')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {(formOptions.periods || []).length > 0 && (
          <select className="search-input" style={{ minWidth: 160 }} value={filterPeriod} onChange={(e) => setFilterPeriod(e.target.value)}
            title={t('secretary.elevesPage.filterPeriod')}>
            <option value="">{t('secretary.elevesPage.filterPeriod')}</option>
            {(formOptions.periods || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}

        {isUniversity ? (
          <>
            <select className="search-input" style={{ minWidth: 160 }} value={filterDept} onChange={(e) => { setFilterDept(e.target.value); setFilterSpecialty(''); setFilterUniClass(''); }} disabled={isSpecialized && !!secretaryScope?.department_id}>
              <option value="">{t('secretary.elevesPage.allDepts')}</option>
              {visibleDepartments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select className="search-input" style={{ minWidth: 160 }} value={filterSpecialty} onChange={(e) => { setFilterSpecialty(e.target.value); setFilterUniClass(''); }} disabled={isSpecialized && !!secretaryScope?.specialty_id}>
              <option value="">{t('secretary.elevesPage.allSpecialties')}</option>
              {filteredSpecialties.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select className="search-input" style={{ minWidth: 130 }} value={filterCycleLevel} onChange={(e) => { setFilterCycleLevel(e.target.value); setFilterUniClass(''); }}>
              <option value="">{t('secretary.elevesPage.allLevels')}</option>
              {(formOptions.cycleLevels || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <select className="search-input" style={{ minWidth: 150 }} value={filterUniClass} onChange={(e) => setFilterUniClass(e.target.value)}>
              <option value="">{t('secretary.elevesPage.allClasses')}</option>
              {filteredUniClasses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </>
        ) : (
          <>
            <select className="search-input" style={{ minWidth: 140 }} value={filterCycleId} onChange={(e) => handleCycleChange(e.target.value)} disabled={isSpecialized && !!secretaryScope?.school_cycle}>
              <option value="">{chooseOpt} cycle</option>
              {visibleCycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {schoolLevels.length > 0 && (
              <select className="search-input" style={{ minWidth: 130 }} value={filterLevel} onChange={(e) => { setFilterLevel(e.target.value); setFilterClass(''); }}>
                <option value="">{chooseOpt} niveau</option>
                {schoolLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            )}
            {schoolClasses.length > 0 && (
              <select className="search-input" style={{ minWidth: 130 }} value={filterClass} onChange={(e) => setFilterClass(e.target.value)}>
                <option value="">{chooseOpt} classe</option>
                {schoolClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
          </>
        )}
      </GlassCard>

      {/* ——— Content ——— */}
      {!hasFilter ? (
        <GlassCard style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-muted)' }}>
          <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>🔍</p>
          <p>{isUniversity ? t('secretary.elevesPage.selectFilterUniv') : t('secretary.elevesPage.selectFilterSchool')}</p>
        </GlassCard>
      ) : loading ? (
        <GlassCard style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-muted)' }}>
          <p>{t('common.loading')}</p>
        </GlassCard>
      ) : (
        <DataTable
          columns={isUniversity ? univColumns : ecoleColumns}
          rows={rows}
          emptyMessage={isUniversity ? t('secretary.elevesPage.noDataUniv') : t('secretary.elevesPage.noDataSchool')}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={isUniversity ? t('secretary.elevesPage.deleteTitle') : t('secretary.elevesPage.deleteTitleSchool')}
        message={t('secretary.elevesPage.deleteMsg')}
        confirmLabel={t('common.delete')}
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      {parentCardStudent && (
        <ParentCard
          student={parentCardStudent}
          t={t}
          onClose={() => setParentCardStudent(null)}
          onDeleted={(studentId) => {
            setRows((prev) => prev.map((r) =>
              r.id === studentId
                ? { ...r, parent_full_name: '', parent_phone: '', parent_ids: [], parent_user_id: null }
                : r
            ));
            addToast(t('secretary.elevesPage.parentCardDeleted'));
          }}
        />
      )}
    </div>
  );
}
