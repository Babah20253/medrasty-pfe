import React, { useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';
import DataTable from '../../components/DataTable';
import { apiGet, apiPost, apiPatch, apiDelete } from '../../utils/api';
import { dateLocale } from '../../i18n/dateLocale';

const TODAY = new Date().toISOString().slice(0, 10);
const fmt   = (d) => new Date(d).toLocaleDateString(dateLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' });

/* ── Badge statut ── */
const StatusBadge = ({ justified, labelYes, labelNo }) => (
  <span style={{
    padding: '0.2rem 0.6rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 600,
    background: justified ? 'rgba(18,183,106,0.1)' : 'rgba(229,62,62,0.1)',
    color: justified ? '#12b76a' : '#e53e3e',
  }}>
    {justified ? labelYes : labelNo}
  </span>
);

export default function SupervisorAbsencesPage() {
  const { addToast } = useToast();
  const { t } = useLanguage();

  /* ── OPTIONS formulaire — cascade via API ── */
  const [cycles,   setCycles]   = useState([]);
  const [levels,   setLevels]   = useState([]);
  const [classes,  setClasses]  = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [allClasses, setAllClasses] = useState([]); // pour le filtre historique

  /* ── Sélecteurs étape 1 ── */
  const [selCycle,   setSelCycle]   = useState('');
  const [selLevel,   setSelLevel]   = useState('');
  const [selClass,   setSelClass]   = useState('');
  const [selSubject, setSelSubject] = useState('');

  /* ── Workflow appel ── */
  const [step,       setStep]       = useState(1);
  const [students,   setStudents]   = useState([]);
  const [loadingStu, setLoadingStu] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [choices,    setChoices]    = useState({});
  const [saving,     setSaving]     = useState(false);
  const [done,       setDone]       = useState(false);

  /* ── Historique ── */
  const [history,     setHistory]     = useState([]);
  const [loadingHist, setLoadingHist] = useState(true);
  const [histCycle,   setHistCycle]   = useState('');
  const [histLevel,   setHistLevel]   = useState('');
  const [histClass,   setHistClass]   = useState('');
  const [histDate,    setHistDate]    = useState(TODAY);
  const [histSearch,  setHistSearch]  = useState('');
  const [histLevels,  setHistLevels]  = useState([]);
  const [histClasses, setHistClasses] = useState([]);

  /* ── Chargement initial : cycles uniquement ── */
  useEffect(() => {
    apiGet('/api/academics/students/form-options/')
      .then((d) => {
        setCycles(d?.cycles || []);
        setAllClasses(d?.classes || []);
      })
      .catch(() => {});
  }, []);

  /* ── Cascade étape 2 : niveaux quand cycle choisi ── */
  useEffect(() => {
    setLevels([]); setClasses([]);
    setSelLevel(''); setSelClass(''); setSelSubject(''); setSubjects([]);
    if (!selCycle) return;
    apiGet(`/api/academics/students/form-options/?cycle_id=${selCycle}`)
      .then((d) => setLevels(d?.cycle_levels || []))
      .catch(() => setLevels([]));
  }, [selCycle]);

  /* ── Cascade étape 3 : classes quand niveau choisi ── */
  useEffect(() => {
    setClasses([]); setSelClass(''); setSelSubject(''); setSubjects([]);
    if (!selCycle || !selLevel) return;
    apiGet(`/api/academics/students/form-options/?cycle_id=${selCycle}&cycle_level_id=${selLevel}`)
      .then((d) => {
        const loaded = d?.classes || [];
        setClasses(loaded);
        /* Alimenter allClasses pour le filtre historique */
        setAllClasses((prev) => {
          const ids = new Set(prev.map((c) => c.id));
          return [...prev, ...loaded.filter((c) => !ids.has(c.id))];
        });
      })
      .catch(() => setClasses([]));
  }, [selLevel]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Matières quand niveau choisi ── */
  useEffect(() => {
    if (!selLevel) { setSubjects([]); return; }
    apiGet(`/api/academics/teaching-assignments/form-options/?cycle_level_id=${selLevel}`)
      .then((d) => setSubjects(d?.structured_subjects || []))
      .catch(() => setSubjects([]));
  }, [selLevel]);

  /* ── Cascade historique : niveaux quand cycle choisi ── */
  useEffect(() => {
    setHistLevels([]); setHistClasses([]);
    setHistLevel(''); setHistClass('');
    if (!histCycle) return;
    apiGet(`/api/academics/students/form-options/?cycle_id=${histCycle}`)
      .then((d) => setHistLevels(d?.cycle_levels || []))
      .catch(() => setHistLevels([]));
  }, [histCycle]);

  /* ── Cascade historique : classes quand niveau choisi ── */
  useEffect(() => {
    setHistClasses([]); setHistClass('');
    if (!histCycle || !histLevel) return;
    apiGet(`/api/academics/students/form-options/?cycle_id=${histCycle}&cycle_level_id=${histLevel}`)
      .then((d) => setHistClasses(d?.classes || []))
      .catch(() => setHistClasses([]));
  }, [histLevel]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Chargement historique ── */
  const loadHistory = (overrides = {}) => {
    const cycle   = overrides.cycle   !== undefined ? overrides.cycle   : histCycle;
    const level   = overrides.level   !== undefined ? overrides.level   : histLevel;
    const classId = overrides.classId !== undefined ? overrides.classId : histClass;
    const date    = overrides.date    !== undefined ? overrides.date    : histDate;
    const search  = overrides.search  !== undefined ? overrides.search  : histSearch;

    setLoadingHist(true);
    const params = new URLSearchParams();
    if (cycle)   params.set('cycle_id',       cycle);
    if (level)   params.set('cycle_level_id', level);
    if (classId) params.set('class_id',       classId);
    if (date)    params.set('date',           date);
    if (search)  params.set('search',         search);
    apiGet(`/api/operations/absences/?${params}`)
      .then((d) => setHistory(Array.isArray(d) ? d : (d?.results || [])))
      .catch(() => setHistory([]))
      .finally(() => setLoadingHist(false));
  };

  useEffect(() => { loadHistory(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Démarrer l'appel ── */
  const startCall = async () => {
    if (!selClass) return;
    setLoadingStu(true);
    try {
      const data = await apiGet(`/api/academics/students/?class_id=${selClass}`);
      const list = Array.isArray(data) ? data : (data?.results || []);
      setStudents(list);
      setCurrentIdx(0);
      setChoices({});
      setDone(false);
      setStep(2);
    } catch {
      addToast(t('supervisor.absencesPage.errorLoadStudents'), 'error');
    } finally {
      setLoadingStu(false);
    }
  };

  const currentStudent = students[currentIdx] || null;
  const setChoice = (val) => setChoices((p) => ({ ...p, [currentStudent.id]: val }));

  /* ── Passer au suivant (sauvegarde si absent) ── */
  const handleNext = async () => {
    if (!currentStudent) return;
    const status = choices[currentStudent.id] || 'present';

    if (status === 'absent') {
      setSaving(true);
      try {
        const body = {
          student: currentStudent.id,
          date: TODAY,
          is_justified: false,
          ...(selSubject ? { structured_subject: Number(selSubject) } : {}),
        };
        const created = await apiPost('/api/operations/absences/', body);
        setHistory((prev) => [created, ...prev]);
      } catch (err) {
        addToast(err?.message || t('supervisor.absencesPage.errorSave'), 'error');
      } finally {
        setSaving(false);
      }
    }

    if (currentIdx < students.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      setDone(true);
      addToast(t('supervisor.absencesPage.toastCallDone'));
    }
  };

  const handlePrev = () => { if (currentIdx > 0) setCurrentIdx((i) => i - 1); };

  /* ── Modifier une absence (toggle justification) ── */
  const handleEdit = async (row) => {
    try {
      const updated = await apiPatch(`/api/operations/absences/${row.id}/`, { is_justified: !row.is_justified });
      setHistory((prev) => prev.map((a) => (a.id === row.id ? { ...a, ...updated } : a)));
      addToast(!row.is_justified
        ? t('supervisor.absencesPage.toastMarkedJustified')
        : t('supervisor.absencesPage.toastMarkedNotJustified'));
    } catch {
      addToast(t('supervisor.absencesPage.errorEdit'), 'error');
    }
  };

  /* ── Supprimer une absence ── */
  const handleDelete = async (id) => {
    try {
      await apiDelete(`/api/operations/absences/${id}/`);
      setHistory((prev) => prev.filter((a) => a.id !== id));
      addToast(t('supervisor.absencesPage.toastDeleted'));
    } catch {
      addToast(t('supervisor.absencesPage.errorDelete'), 'error');
    }
  };

  /* ── Colonnes historique ── */
  const histCols = [
    { key: 'student_name',            label: t('supervisor.absencesPage.colStudent')   },
    { key: 'class_name',              label: t('supervisor.absencesPage.colClass')  },
    { key: 'structured_subject_name', label: t('supervisor.absencesPage.colSubject') },
    { key: 'date',   label: t('supervisor.absencesPage.colDate'),   render: (r) => fmt(r.date) },
    {
      key: 'status',
      label: t('supervisor.absencesPage.colStatus'),
      render: (r) => (
        <StatusBadge
          justified={r.is_justified}
          labelYes={t('supervisor.absencesPage.justified')}
          labelNo={t('supervisor.absencesPage.notJustified')}
        />
      ),
    },
    {
      key: 'actions', label: '',
      render: (r) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn btn--ghost btn--sm"
            style={{ color: r.is_justified ? '#e53e3e' : '#12b76a' }}
            onClick={() => handleEdit(r)}>
            {r.is_justified ? t('supervisor.absencesPage.notJustified') : t('supervisor.absencesPage.btnJustify')}
          </button>
          <button type="button" className="btn btn--ghost btn--sm" style={{ color: '#e53e3e' }}
            onClick={() => handleDelete(r.id)}>
            {t('supervisor.absencesPage.btnDelete')}
          </button>
        </div>
      ),
    },
  ];

  /* ── Rendu ── */
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('supervisor.absencesPage.title')}</h1>
          <p className="page-header__sub">
            {t('supervisor.absencesPage.subtitle').replace('{date}', fmt(TODAY))}
          </p>
        </div>
        {step === 2 && !done && (
          <button type="button" className="btn btn--ghost" onClick={() => { setStep(1); setDone(false); }}>
            {t('supervisor.absencesPage.btnBack')}
          </button>
        )}
      </header>

      {/* ═══ ÉTAPE 1 — Sélection ═══ */}
      {step === 1 && (
        <GlassCard style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.25rem' }}>{t('supervisor.absencesPage.callParams')}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>

            {/* Cycle */}
            <label className="field">
              <span>{t('supervisor.absencesPage.labelCycle')}</span>
              <select className="search-input" value={selCycle} onChange={(e) => setSelCycle(e.target.value)}>
                <option value="">{t('supervisor.absencesPage.allCycles')}</option>
                {cycles.map((c) => (
                  <option key={c.id ?? c.value} value={c.id ?? c.value}>{c.name ?? c.label}</option>
                ))}
              </select>
            </label>

            {/* Niveau */}
            <label className="field">
              <span>{t('supervisor.absencesPage.labelLevel')}</span>
              <select className="search-input" value={selLevel} onChange={(e) => setSelLevel(e.target.value)}
                disabled={!selCycle}>
                <option value="">{selCycle ? t('supervisor.absencesPage.chooseLevel') : t('supervisor.absencesPage.selectCycleFirst')}</option>
                {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </label>

            {/* Classe */}
            <label className="field">
              <span>{t('supervisor.absencesPage.labelClass')} <span style={{ color: '#e53e3e' }}>*</span></span>
              <select className="search-input" value={selClass} onChange={(e) => setSelClass(e.target.value)}
                disabled={!selLevel}>
                <option value="">{selLevel ? t('supervisor.absencesPage.chooseClass') : t('supervisor.absencesPage.selectLevelFirst')}</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>

            {/* Matière */}
            <label className="field">
              <span>{t('supervisor.absencesPage.labelSubject')} <span style={{ fontSize: '0.75rem', fontWeight: 400 }}>{t('supervisor.absencesPage.subjectOptional')}</span></span>
              <select className="search-input" value={selSubject} onChange={(e) => setSelSubject(e.target.value)}>
                <option value="">{t('supervisor.absencesPage.allSubjects')}</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          </div>

          <button type="button" className="btn btn--primary" disabled={!selClass || loadingStu} onClick={startCall}>
            {loadingStu ? t('supervisor.absencesPage.btnLoading') : t('supervisor.absencesPage.btnStartCall')}
          </button>
        </GlassCard>
      )}

      {/* ═══ ÉTAPE 2 — Élève par élève ═══ */}
      {step === 2 && !done && currentStudent && (
        <GlassCard style={{ marginBottom: '2rem', maxWidth: 520 }}>
          {/* Barre progression */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              {currentIdx + 1} / {students.length}
            </span>
            <div style={{ flex: 1, height: 6, borderRadius: 99, background: 'var(--border-color,rgba(0,0,0,0.1))' }}>
              <div style={{ height: '100%', borderRadius: 99, background: 'var(--color-primary,#465fff)', width: `${((currentIdx + 1) / students.length) * 100}%`, transition: 'width 0.3s' }} />
            </div>
          </div>

          {/* Info élève */}
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--color-primary,#465fff)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', fontWeight: 700, margin: '0 auto 0.6rem' }}>
              {(currentStudent.full_name || '?')[0].toUpperCase()}
            </div>
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>{currentStudent.full_name}</h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {t('supervisor.absencesPage.colDate')} : <strong>{fmt(TODAY)}</strong>
              {selSubject && subjects.find((s) => String(s.id) === selSubject) && (
                <> · <strong>{subjects.find((s) => String(s.id) === selSubject)?.name}</strong></>
              )}
            </p>
          </div>

          {/* Présent / Absent */}
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', margin: '1.25rem 0' }}>
            {['present', 'absent'].map((val) => {
              const active = (choices[currentStudent.id] || 'present') === val;
              const isAbs  = val === 'absent';
              return (
                <button key={val} type="button" onClick={() => setChoice(val)}
                  style={{ padding: '0.7rem 2rem', borderRadius: 999, border: `2px solid ${active ? (isAbs ? '#e53e3e' : '#12b76a') : 'var(--border-color,rgba(0,0,0,0.15))'}`, background: active ? (isAbs ? 'rgba(229,62,62,0.1)' : 'rgba(18,183,106,0.1)') : 'transparent', color: active ? (isAbs ? '#e53e3e' : '#12b76a') : 'var(--text-muted)', fontWeight: active ? 700 : 400, fontSize: '0.95rem', cursor: 'pointer' }}>
                  {isAbs ? t('supervisor.absencesPage.absent') : t('supervisor.absencesPage.present')}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
            <button type="button" className="btn btn--ghost" onClick={handlePrev} disabled={currentIdx === 0}>{t('supervisor.absencesPage.btnPrev')}</button>
            <button type="button" className="btn btn--primary" onClick={handleNext} disabled={saving}>
              {saving
                ? t('supervisor.absencesPage.btnSaving')
                : currentIdx < students.length - 1
                  ? t('supervisor.absencesPage.btnNext')
                  : t('supervisor.absencesPage.btnFinish')}
            </button>
          </div>
        </GlassCard>
      )}

      {/* ═══ FIN ═══ */}
      {step === 2 && done && (
        <GlassCard style={{ marginBottom: '2rem', maxWidth: 520, textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>✅</div>
          <h2 style={{ marginBottom: '0.5rem' }}>{t('supervisor.absencesPage.callDone')}</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            {t('supervisor.absencesPage.absencesRecorded').replace('{count}', Object.values(choices).filter((v) => v === 'absent').length)}
          </p>
          <button type="button" className="btn btn--primary" onClick={() => { setStep(1); setDone(false); }}>
            {t('supervisor.absencesPage.btnNewCall')}
          </button>
        </GlassCard>
      )}

      {/* ═══ HISTORIQUE ═══ */}
      <section>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>
          {t('supervisor.absencesPage.historyTitle')}
          <span style={{ marginInlineStart: '0.5rem', fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>({history.length})</span>
        </h2>

        <GlassCard style={{ marginBottom: '1rem', padding: '0.75rem 1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>

            {/* Cycle filtre */}
            <select className="search-input" value={histCycle}
              onChange={(e) => setHistCycle(e.target.value)}>
              <option value="">{t('supervisor.absencesPage.allCycles')}</option>
              {cycles.map((c) => <option key={c.id ?? c.value} value={c.id ?? c.value}>{c.name ?? c.label}</option>)}
            </select>

            {/* Niveau filtre */}
            <select className="search-input" value={histLevel}
              onChange={(e) => setHistLevel(e.target.value)}
              disabled={!histCycle}>
              <option value="">{histCycle ? t('supervisor.absencesPage.allLevels') : t('supervisor.absencesPage.cycleLevelFirst')}</option>
              {histLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>

            {/* Classe filtre */}
            <select className="search-input" value={histClass}
              onChange={(e) => setHistClass(e.target.value)}
              disabled={!histLevel}>
              <option value="">{histLevel ? t('supervisor.absencesPage.allClasses') : t('supervisor.absencesPage.levelFirst')}</option>
              {histClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>

            {/* Date */}
            <input className="search-input" type="date" value={histDate}
              onChange={(e) => setHistDate(e.target.value)} />

            {/* Recherche élève */}
            <input className="search-input" type="text" placeholder={t('supervisor.absencesPage.placeholderSearchStudent')}
              value={histSearch} onChange={(e) => setHistSearch(e.target.value)}
              style={{ gridColumn: 'span 2' }}
              onKeyDown={(e) => e.key === 'Enter' && loadHistory()} />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => loadHistory()}>{t('supervisor.absencesPage.btnSearch')}</button>
            {(histCycle || histLevel || histClass || histDate !== TODAY || histSearch) && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => {
                setHistCycle(''); setHistLevel(''); setHistClass('');
                setHistDate(TODAY); setHistSearch('');
                loadHistory({ cycle: '', level: '', classId: '', date: TODAY, search: '' });
              }}>{t('supervisor.absencesPage.btnReset')}</button>
            )}
          </div>
        </GlassCard>

        {loadingHist
          ? <p style={{ color: 'var(--text-muted)' }}>{t('common.loading')}</p>
          : <DataTable columns={histCols} rows={history} emptyMessage={t('supervisor.absencesPage.emptyMessage')} />
        }
      </section>
    </div>
  );
}
