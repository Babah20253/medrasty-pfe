import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useMe } from '../../context/MeContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';
import { apiGet, apiPost, apiDelete, apiUpload } from '../../utils/api';
import { dateLocale } from '../../i18n/dateLocale';

const fmt = (d) => { if (!d) return '—'; return new Date(d).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', year: 'numeric' }); };

/* ── Temps relatif ── */
function relativeTime(dateStr, now, t) {
  if (!dateStr) return '—';
  const diff = Math.max(0, now - new Date(dateStr).getTime());
  const s = Math.floor(diff / 1000);
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  const d = Math.floor(diff / 86_400_000);
  const w = Math.floor(diff / 604_800_000);
  if (s < 10)  return t('supervisor.annoncesPage.relativeNow');
  if (s < 60)  return (s > 1 ? t('supervisor.annoncesPage.relativeSecPlural') : t('supervisor.annoncesPage.relativeSec')).replace('{n}', s);
  if (m < 60)  return (m > 1 ? t('supervisor.annoncesPage.relativeMinPlural') : t('supervisor.annoncesPage.relativeMin')).replace('{n}', m);
  if (h < 24)  return (h > 1 ? t('supervisor.annoncesPage.relativeHourPlural') : t('supervisor.annoncesPage.relativeHour')).replace('{n}', h);
  if (d < 7)   return (d > 1 ? t('supervisor.annoncesPage.relativeDayPlural') : t('supervisor.annoncesPage.relativeDay')).replace('{n}', d);
  return (w > 1 ? t('supervisor.annoncesPage.relativeWeekPlural') : t('supervisor.annoncesPage.relativeWeek')).replace('{n}', w);
}


/* ── Icônes ── */
const PdfSvg = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
    <line x1="8" y1="13" x2="16" y2="13"/>
  </svg>
);
const PdfSm = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
  </svg>
);
const ImgSm = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#3182ce" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
  </svg>
);
const IconTrash = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
  </svg>
);
const IconEye = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
  </svg>
);

/* ── Miniature fichier ── */
function FileThumb({ entry, onRemove }) {
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      {entry.type === 'image' ? (
        <img src={entry.url} alt={entry.name} style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: 8, border: '2px solid rgba(49,130,206,0.3)', display: 'block' }} />
      ) : (
        <div style={{ width: 88, height: 88, borderRadius: 8, border: '2px solid rgba(229,62,62,0.3)', background: 'rgba(229,62,62,0.06)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '0 6px', boxSizing: 'border-box' }}>
          <PdfSvg />
          <span style={{ fontSize: '0.6rem', color: '#c53030', fontWeight: 600, textAlign: 'center', wordBreak: 'break-all', lineHeight: 1.2, overflow: 'hidden', maxHeight: 24 }}>{entry.name}</span>
        </div>
      )}
      {onRemove && (
        <button type="button" onClick={onRemove}
          style={{ position: 'absolute', top: -6, insetInlineEnd: -6, width: 18, height: 18, borderRadius: '50%', background: '#e53e3e', border: '2px solid #fff', color: '#fff', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, zIndex: 1 }}>
          ×
        </button>
      )}
    </div>
  );
}

/* ── Lien pièce jointe ── */
function AttachLink({ att }) {
  const isPdf = att.attachment_type === 'pdf' || att.original_name?.toLowerCase().endsWith('.pdf');
  return (
    <a href={att.url} target="_blank" rel="noreferrer" download={att.original_name}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.55rem', background: isPdf ? 'rgba(229,62,62,0.07)' : 'rgba(49,130,206,0.07)', border: `1px solid ${isPdf ? 'rgba(229,62,62,0.2)' : 'rgba(49,130,206,0.2)'}`, borderRadius: 6, fontSize: '0.74rem', textDecoration: 'none', color: 'var(--text-primary)' }}>
      {isPdf ? <PdfSm /> : <ImgSm />}
      <span style={{ maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.original_name}</span>
    </a>
  );
}

/* ── Barre de lecture ── */
function ReadProgress({ readCount, recipientCount }) {
  if (!recipientCount) return null;
  const read = readCount ?? 0;
  const pct  = Math.min(100, Math.round((read / recipientCount) * 100));
  const color = pct >= 75 ? '#12b76a' : pct >= 40 ? '#f79009' : '#e53e3e';
  return (
    <div style={{ marginTop: '0.65rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          {read} / {recipientCount}
        </span>
        <span style={{ fontSize: '0.74rem', fontWeight: 700, color }}>{pct}%</span>
      </div>
      <div style={{ height: 5, borderRadius: 99, background: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  );
}

export default function SupervisorAnnoncesPage() {
  const { addToast } = useToast();
  const { me } = useMe();
  const { t } = useLanguage();
  const docRef = useRef(null);
  const imgRef = useRef(null);

  /* Horloge pour le temps relatif — tick toutes les 10 s */
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(id);
  }, []);

  /* ── Form options ── */
  const [formOpts, setFormOpts] = useState({
    school_type: 'school', cycles: [], levels: [], classes: [],
    departments: [], specialties: [], cycle_levels: [],
    target_audiences: ['parents', 'students', 'both'],
  });

  useEffect(() => {
    apiGet('/api/notifications/announcements/form-options/')
      .then((d) => setFormOpts((p) => ({ ...p, ...d })))
      .catch(() => {});
  }, []);

  const isUniversity = formOpts.school_type === 'university';

  /* Quand form-options charge et c'est une université, adapter l'audience */
  useEffect(() => {
    if (isUniversity && audience === 'parents') {
      const audiences = formOpts.target_audiences || [];
      setAudience(audiences.includes('students') ? 'students' : audiences[0] || 'students');
    }
  }, [isUniversity]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Formulaire ── */
  const [title,     setTitle]     = useState('');
  const [message,   setMessage]   = useState('');
  const [audience,  setAudience]  = useState('parents');
  const [target,    setTarget]    = useState('all');
  const [selDept,   setSelDept]   = useState('');
  const [selSpec,   setSelSpec]   = useState('');
  const [selCycle,  setSelCycle]  = useState('');
  const [selLevel,  setSelLevel]  = useState('');
  const [selClass,  setSelClass]  = useState('');
  const [selStudent,setSelStudent]= useState('');
  const [studentQ,  setStudentQ]  = useState('');
  const [files,     setFiles]     = useState([]);

  /* ── Prévisualisation ── */
  const [preview,     setPreview]     = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [previewing,  setPreviewing]  = useState(false);

  /* ── Envoi ── */
  const [sending, setSending] = useState(false);

  /* ── Liste annonces + filtres ciblage ── */
  const [announcements, setAnnouncements] = useState([]);
  const [loadingList,   setLoadingList]   = useState(true);
  const [searchQ,       setSearchQ]       = useState('');
  /* filtres liste école */
  const [fSchoolCycle, setFSchoolCycle] = useState('');
  const [fLevelId,     setFLevelId]     = useState('');
  const [fClassId,     setFClassId]     = useState('');
  /* filtres liste université */
  const [fDeptId,      setFDeptId]      = useState('');
  const [fSpecId,      setFSpecId]      = useState('');
  const [fCycleId,     setFCycleId]     = useState('');
  const [fCycleLevelId,setFCycleLevelId]= useState('');

  /* ── Autocomplete élève ── */
  const [students, setStudents] = useState([]);

  /* Chargement liste avec filtres ciblage */
  const loadList = () => {
    setLoadingList(true);
    const params = new URLSearchParams();
    if (searchQ)      params.set('q',              searchQ);
    if (!isUniversity) {
      if (fSchoolCycle) params.set('school_cycle', fSchoolCycle);
      if (fLevelId)     params.set('level_id',     fLevelId);
      if (fClassId)     params.set('class_id',     fClassId);
    } else {
      if (fDeptId)       params.set('department_id',  fDeptId);
      if (fSpecId)       params.set('specialty_id',   fSpecId);
      if (fCycleId)      params.set('cycle_id',       fCycleId);
      if (fCycleLevelId) params.set('cycle_level_id', fCycleLevelId);
      if (fClassId)      params.set('class_id',       fClassId);
    }
    const qs = params.toString() ? `?${params}` : '';
    apiGet(`/api/notifications/announcements/${qs}`)
      .then((d) => setAnnouncements(d?.results || (Array.isArray(d) ? d : [])))
      .catch(() => setAnnouncements([]))
      .finally(() => setLoadingList(false));
  };
  useEffect(() => { loadList(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* Autocomplete élève — endpoint dédié pour les annonces */
  useEffect(() => {
    if (studentQ.trim().length < 2) { setStudents([]); return; }
    apiGet(`/api/notifications/announcements/search-students/?q=${encodeURIComponent(studentQ)}`)
      .then((d) => setStudents(Array.isArray(d) ? d : []))
      .catch(() => setStudents([]));
  }, [studentQ]);

  /* Filtres niveaux par cycle sélectionné */
  const filteredLevels = useMemo(() => {
    if (isUniversity) {
      const allLevels = formOpts.cycle_levels || [];
      if (!selCycle) return allLevels;
      return allLevels.filter((l) => String(l.cycle_id) === selCycle);
    }
    /* École : le backend ne retourne pas school_cycle sur les niveaux.
       On déduit les niveaux disponibles depuis les classes du cycle sélectionné. */
    const allLevels = formOpts.levels || [];
    if (!selCycle) return allLevels;
    const levelIdsInCycle = new Set(
      (formOpts.classes || [])
        .filter((c) => String(c.school_cycle) === selCycle || !c.school_cycle)
        .map((c) => String(c.level_id))
    );
    return allLevels.filter((l) => levelIdsInCycle.has(String(l.id)));
  }, [formOpts.levels, formOpts.cycle_levels, formOpts.classes, isUniversity, selCycle]);

  /* Filtres classes par dép/spec/niveau */
  const filteredClasses = useMemo(() => {
    let cls = formOpts.classes || [];
    if (selDept)  cls = cls.filter((c) => String(c.department_id) === selDept);
    if (selSpec)  cls = cls.filter((c) => String(c.specialty_id)  === selSpec);
    if (selLevel) cls = cls.filter((c) => String(c.level_id) === selLevel);
    return cls;
  }, [formOpts.classes, selDept, selSpec, selLevel]);

  /* Fichiers */
  const addFiles = (rawFiles, type) => {
    const entries = Array.from(rawFiles).map((f) => ({ id: `${Date.now()}-${Math.random()}`, file: f, url: URL.createObjectURL(f), name: f.name, type }));
    setFiles((p) => [...p, ...entries]);
  };
  const onAddDocs = (e) => { addFiles(e.target.files, 'pdf');   e.target.value = ''; };
  const onAddImgs = (e) => { addFiles(e.target.files, 'image'); e.target.value = ''; };
  const removeFile = (id) => setFiles((p) => p.filter((f) => f.id !== id));

  const canSend = title.trim() && message.trim();

  /* ── Corps du ciblage ── */
  const buildTargetBody = () => {
    const body = {};
    if (isUniversity) {
      /* Université — champs numériques */
      if (selDept)   body.department  = Number(selDept);
      if (selSpec)   body.specialty   = Number(selSpec);
      if (selCycle)  body.cycle       = Number(selCycle);
      if (selLevel)  body.cycle_level = Number(selLevel);
      if (selClass)  body.school_class = Number(selClass);
      if (selStudent) body.student    = Number(selStudent);
    } else {
      /* École — school_cycle = valeur string (ex: "college"), level et class = ID */
      if (target === 'cycle'   && selCycle)   body.school_cycle  = selCycle;
      if (target === 'level'   && selLevel)   body.level         = Number(selLevel);
      if (target === 'class'   && selClass)   body.school_class  = Number(selClass);
      if (target === 'student' && selStudent)  body.student       = Number(selStudent);
    }
    return body;
  };

  /* ── Prévisualiser ── */
  const handlePreview = async () => {
    setPreviewing(true);
    try {
      const body = { target_audience: audience, ...buildTargetBody() };
      const data = await apiPost('/api/notifications/announcements/preview/', body);
      setPreviewData(data);
      setPreview(true);
    } catch (err) {
      addToast(err?.message || t('supervisor.annoncesPage.errorPreview'), 'error');
    } finally {
      setPreviewing(false);
    }
  };

  /* ── Envoyer ── */
  const handleSend = async (e) => {
    e.preventDefault();
    if (!canSend) return;
    setSending(true);
    setPreview(false);
    try {
      const fd = new FormData();
      fd.append('title',           title.trim());
      fd.append('message',         message.trim());
      fd.append('target_audience', audience);
      Object.entries(buildTargetBody()).forEach(([k, v]) => fd.append(k, v));
      files.forEach((f) => fd.append(f.type === 'pdf' ? 'documents' : 'images', f.file));

      const res = await apiUpload('/api/notifications/announcements/', fd, 'POST');
      addToast(t('supervisor.annoncesPage.toastSent').replace('{count}', res.recipient_count ?? '?'));

      setTitle(''); setMessage(''); setFiles([]);
      setTarget('all'); setAudience('parents');
      setSelDept(''); setSelSpec(''); setSelCycle(''); setSelLevel(''); setSelClass(''); setSelStudent(''); setStudentQ('');
      setPreviewData(null);
      loadList();
    } catch (err) {
      addToast(err?.message || t('supervisor.annoncesPage.errorSend'), 'error');
    } finally {
      setSending(false);
    }
  };

  /* ── Supprimer annonce ── */
  const handleDelete = async (id) => {
    try {
      await apiDelete(`/api/notifications/announcements/${id}/`);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      addToast(t('supervisor.annoncesPage.toastDeleted'));
    } catch {
      addToast(t('supervisor.annoncesPage.errorDelete'), 'error');
    }
  };

  /* ── Rendu ── */
  return (
    <div className="page">
      <header className="page-header">
        <div><h1>{t('supervisor.annoncesPage.title')}</h1><p className="page-header__sub">{t('supervisor.annoncesPage.subtitle')}</p></div>
      </header>

      {/* ═══ Formulaire ═══ */}
      <GlassCard style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.25rem' }}>{t('supervisor.annoncesPage.newAnnouncement')}</h2>
        <form onSubmit={handleSend}>

          {/* Titre */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
              {t('supervisor.annoncesPage.labelTitle')} <span style={{ color: '#e53e3e' }}>*</span>
            </label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('supervisor.annoncesPage.placeholderTitle')}
              style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid var(--border-color,rgba(0,0,0,0.15))', background: 'var(--surface,#fff)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }} />
          </div>

          {/* Message */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
              {t('supervisor.annoncesPage.labelMessage')} <span style={{ color: '#e53e3e' }}>*</span>
            </label>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('supervisor.annoncesPage.placeholderMessage')} rows={4}
              style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: 8, border: '1px solid var(--border-color,rgba(0,0,0,0.15))', background: 'var(--surface,#fff)', color: 'var(--text-primary)', fontSize: '0.88rem', resize: 'vertical', outline: 'none', boxSizing: 'border-box' }} />
          </div>

          {/* Audience */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>{t('supervisor.annoncesPage.labelAudience')}</label>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {[
                { val: 'parents', label: t('supervisor.annoncesPage.audienceParents') },
                { val: 'students', label: t('supervisor.annoncesPage.audienceStudents') },
                { val: 'both', label: t('supervisor.annoncesPage.audienceBoth') },
              ].map(({ val, label }) => (
                <button key={val} type="button" onClick={() => setAudience(val)}
                  style={{ padding: '0.25rem 0.7rem', borderRadius: 999, border: `2px solid ${audience === val ? 'var(--color-primary,#465fff)' : 'var(--border-color,rgba(0,0,0,0.15))'}`, background: audience === val ? 'var(--color-primary,#465fff)' : 'transparent', color: audience === val ? '#fff' : 'var(--text-primary)', fontWeight: audience === val ? 600 : 400, fontSize: '0.8rem', cursor: 'pointer' }}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Pièces jointes */}
          <div style={{ marginBottom: '1.1rem' }}>
            <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{t('supervisor.annoncesPage.labelAttachments')}</p>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <input ref={docRef} type="file" multiple accept=".pdf" onChange={onAddDocs} style={{ display: 'none' }} />
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => docRef.current?.click()} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}><PdfSm /> {t('supervisor.annoncesPage.btnPdf')}</button>
              <input ref={imgRef} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={onAddImgs} style={{ display: 'none' }} />
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => imgRef.current?.click()} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}><ImgSm /> {t('supervisor.annoncesPage.btnImages')}</button>
            </div>
            {files.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '0.75rem', padding: '0.75rem', background: 'rgba(0,0,0,0.025)', borderRadius: 10, border: '1.5px dashed rgba(0,0,0,0.1)' }}>
                {files.map((f) => <FileThumb key={f.id} entry={f} onRemove={() => removeFile(f.id)} />)}
              </div>
            )}
          </div>

          {/* Ciblage */}
          <div style={{ marginBottom: '1.25rem' }}>
            <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{t('supervisor.annoncesPage.labelTargeting')}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem' }}>
              {[
                { val: 'all',     label: isUniversity ? t('supervisor.annoncesPage.targetAllUniv') : t('supervisor.annoncesPage.targetAll') },
                { val: 'cycle',   label: t('supervisor.annoncesPage.targetCycle')   },
                { val: 'level',   label: t('supervisor.annoncesPage.targetLevel')  },
                { val: 'class',   label: t('supervisor.annoncesPage.targetClass')  },
                { val: 'student', label: t('supervisor.annoncesPage.targetStudent') },
              ].map(({ val, label }) => (
                <button key={val} type="button" onClick={() => setTarget(val)}
                  style={{ padding: '0.25rem 0.7rem', borderRadius: 999, border: `2px solid ${target === val ? 'var(--color-primary,#465fff)' : 'var(--border-color,rgba(0,0,0,0.15))'}`, background: target === val ? 'var(--color-primary,#465fff)' : 'transparent', color: target === val ? '#fff' : 'var(--text-primary)', fontWeight: target === val ? 600 : 400, fontSize: '0.8rem', cursor: 'pointer' }}>
                  {label}
                </button>
              ))}
            </div>

            {target !== 'all' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '0.75rem' }}>
                {isUniversity && (
                  <select className="search-input" value={selDept} onChange={(e) => { setSelDept(e.target.value); setSelSpec(''); setSelClass(''); }}>
                    <option value="">{t('supervisor.annoncesPage.placeholderDept')}</option>
                    {(formOpts.departments || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                )}
                {isUniversity && (
                  <select className="search-input" value={selSpec} onChange={(e) => { setSelSpec(e.target.value); setSelClass(''); }}>
                    <option value="">{t('supervisor.annoncesPage.placeholderSpecialty')}</option>
                    {(formOpts.specialties || []).filter((s) => !selDept || String(s.department_id) === selDept).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                )}
                {(target === 'cycle' || target === 'level' || target === 'class' || target === 'student') && (
                  <select className="search-input" value={selCycle} onChange={(e) => { setSelCycle(e.target.value); setSelLevel(''); setSelClass(''); }}>
                    <option value="">{t('supervisor.annoncesPage.placeholderCycle')}</option>
                    {(formOpts.cycles || []).map((c) => <option key={c.id ?? c.value} value={c.value ?? c.id}>{c.label ?? c.name}</option>)}
                  </select>
                )}
                {(target === 'level' || target === 'class' || target === 'student') && (
                  <select className="search-input" value={selLevel} onChange={(e) => { setSelLevel(e.target.value); setSelClass(''); }}>
                    <option value="">{t('supervisor.annoncesPage.placeholderLevel')}</option>
                    {filteredLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                )}
                {(target === 'class' || target === 'student') && (
                  <select className="search-input" value={selClass} onChange={(e) => setSelClass(e.target.value)}>
                    <option value="">{t('supervisor.annoncesPage.placeholderClass')}</option>
                    {filteredClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                )}
              </div>
            )}

            {target === 'student' && (
              <div style={{ marginTop: '0.75rem', position: 'relative' }}>
                <input className="search-input" style={{ width: '100%' }} value={studentQ}
                  onChange={(e) => { setStudentQ(e.target.value); setSelStudent(''); }}
                  placeholder={t('supervisor.annoncesPage.placeholderSearchStudent')} />
                {students.length > 0 && (
                  <div style={{ position: 'absolute', zIndex: 10, insetInlineStart: 0, insetInlineEnd: 0, background: 'var(--surface,#fff)', border: '1px solid var(--border-color,rgba(0,0,0,0.1))', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.1)', marginTop: 4 }}>
                    {students.map((s) => (
                      <button key={s.id} type="button" onClick={() => { setStudentQ(s.full_name); setSelStudent(s.id); setStudents([]); }}
                        style={{ display: 'block', width: '100%', textAlign: 'start', padding: '0.6rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.88rem' }}>
                        {s.full_name} <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>— {s.class_name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Boutons */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="btn btn--ghost" disabled={!canSend || previewing} onClick={handlePreview}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <IconEye /> {previewing ? t('supervisor.annoncesPage.btnPreviewing') : t('supervisor.annoncesPage.btnPreview')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={sending || !canSend}>
              {sending ? t('supervisor.annoncesPage.btnSending') : t('supervisor.annoncesPage.btnSend')}
            </button>
          </div>
        </form>
      </GlassCard>

      {/* ═══ Prévisualisation ═══ */}
      {preview && previewData && (
        <GlassCard style={{ marginBottom: '2rem', border: '2px solid var(--color-primary,#465fff)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>{t('supervisor.annoncesPage.previewTitle')}</h2>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPreview(false)}>{t('supervisor.annoncesPage.btnClosePreview')}</button>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <span style={{ padding: '0.2rem 0.7rem', borderRadius: 999, background: 'rgba(18,183,106,0.1)', color: '#12b76a', fontWeight: 700, fontSize: '0.82rem' }}>
              {t('supervisor.annoncesPage.recipientCount').replace('{count}', previewData.recipient_count)}
            </span>
            {previewData.student_count && (
              <span style={{ padding: '0.2rem 0.7rem', borderRadius: 999, background: 'rgba(70,95,255,0.1)', color: '#465fff', fontSize: '0.82rem' }}>
                {t('supervisor.annoncesPage.studentCount').replace('{count}', previewData.student_count)}
              </span>
            )}
          </div>
          <h3 style={{ margin: '0 0 0.5rem', fontWeight: 700 }}>{title}</h3>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: files.length ? '0.75rem' : 0 }}>{message}</p>
          {files.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {files.map((f) => <FileThumb key={f.id} entry={f} />)}
            </div>
          )}
        </GlassCard>
      )}

      {/* ═══ Liste ═══ */}
      <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>
        {t('supervisor.annoncesPage.sentTitle')} <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>({announcements.length})</span>
      </h2>

      <GlassCard style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem', padding: '0.75rem 1rem', alignItems: 'center' }}>
        {/* Recherche texte */}
        <input className="search-input" placeholder={t('supervisor.annoncesPage.filterSearch')} value={searchQ} onChange={(e) => setSearchQ(e.target.value)} style={{ minWidth: 160 }} />

        {/* Filtres école */}
        {!isUniversity && (
          <>
            <select className="search-input" style={{ minWidth: 140 }} value={fSchoolCycle} onChange={(e) => setFSchoolCycle(e.target.value)}>
              <option value="">{t('supervisor.annoncesPage.filterAllCycles')}</option>
              {(formOpts.cycles || []).map((c) => <option key={c.value ?? c.id} value={c.value ?? c.id}>{c.label ?? c.name}</option>)}
            </select>
            <select className="search-input" style={{ minWidth: 140 }} value={fLevelId} onChange={(e) => setFLevelId(e.target.value)}>
              <option value="">{t('supervisor.annoncesPage.filterAllLevels')}</option>
              {(formOpts.levels || [])
                .filter((l) => !fSchoolCycle || l.school_cycle === fSchoolCycle)
                .map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <select className="search-input" style={{ minWidth: 140 }} value={fClassId} onChange={(e) => setFClassId(e.target.value)}>
              <option value="">{t('supervisor.annoncesPage.filterAllClasses')}</option>
              {(formOpts.classes || [])
                .filter((c) => !fLevelId || String(c.level_id) === fLevelId)
                .map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </>
        )}

        {/* Filtres université */}
        {isUniversity && (
          <>
            <select className="search-input" style={{ minWidth: 150 }} value={fDeptId} onChange={(e) => { setFDeptId(e.target.value); setFSpecId(''); }}>
              <option value="">{t('supervisor.annoncesPage.filterAllDepts')}</option>
              {(formOpts.departments || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select className="search-input" style={{ minWidth: 150 }} value={fSpecId} onChange={(e) => setFSpecId(e.target.value)}>
              <option value="">{t('supervisor.annoncesPage.filterAllSpecs')}</option>
              {(formOpts.specialties || [])
                .filter((s) => !fDeptId || String(s.department_id) === fDeptId)
                .map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select className="search-input" style={{ minWidth: 130 }} value={fCycleId} onChange={(e) => { setFCycleId(e.target.value); setFCycleLevelId(''); }}>
              <option value="">{t('supervisor.annoncesPage.filterAllCycles')}</option>
              {(formOpts.cycles || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="search-input" style={{ minWidth: 130 }} value={fCycleLevelId} onChange={(e) => setFCycleLevelId(e.target.value)}>
              <option value="">{t('supervisor.annoncesPage.filterAllLevels')}</option>
              {(formOpts.cycle_levels || [])
                .filter((l) => !fCycleId || String(l.cycle_id) === fCycleId)
                .map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <select className="search-input" style={{ minWidth: 140 }} value={fClassId} onChange={(e) => setFClassId(e.target.value)}>
              <option value="">{t('supervisor.annoncesPage.filterAllClasses')}</option>
              {(formOpts.classes || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </>
        )}

        <button type="button" className="btn btn--primary btn--sm" onClick={loadList}>{t('supervisor.annoncesPage.btnFilter')}</button>
        {(searchQ || fSchoolCycle || fLevelId || fClassId || fDeptId || fSpecId || fCycleId || fCycleLevelId) && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => {
            setSearchQ(''); setFSchoolCycle(''); setFLevelId(''); setFClassId('');
            setFDeptId(''); setFSpecId(''); setFCycleId(''); setFCycleLevelId('');
          }}>{t('supervisor.annoncesPage.btnReset')}</button>
        )}
      </GlassCard>

      {loadingList ? (
        <p style={{ color: 'var(--text-muted)' }}>{t('supervisor.annoncesPage.loading')}</p>
      ) : announcements.length === 0 ? (
        <GlassCard><p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '1.5rem 0' }}>{t('supervisor.annoncesPage.noAnnouncements')}</p></GlassCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {announcements.map((ann) => {
            const senderName = ann.created_by_name || me?.full_name || t('supervisor.profilePage.role');
            const senderPhoto = ann.created_by_photo || me?.profile_photo || null;
            const initial = (senderName[0] || 'S').toUpperCase();
            const ts = ann.sent_at || ann.created_at;
            return (
              <GlassCard key={ann.id} style={{ padding: '1rem 1.25rem' }}>
                {/* ── En-tête : avatar + nom + temps relatif + supprimer ── */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  {/* Avatar */}
                  {senderPhoto ? (
                    <img
                      src={senderPhoto}
                      alt={senderName}
                      style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '2px solid var(--color-primary,#465fff)' }}
                    />
                  ) : (
                    <div style={{
                      width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
                      background: 'linear-gradient(135deg,#465fff,#7c3aed)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#fff', fontWeight: 700, fontSize: '1.05rem',
                    }}>
                      {initial}
                    </div>
                  )}

                  {/* Nom + temps relatif */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem', display: 'block' }}>
                      {senderName}
                    </span>
                    <span
                      title={fmt(ts)}
                      style={{ fontSize: '0.76rem', color: 'var(--text-muted)', cursor: 'default' }}
                    >
                      {relativeTime(ts, now, t)}
                    </span>
                  </div>

                  {/* Bouton supprimer */}
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    style={{ color: '#e53e3e', flexShrink: 0, padding: '0.25rem 0.5rem' }}
                    onClick={() => handleDelete(ann.id)}
                    title={t('common.delete')}
                  >
                    <IconTrash />
                  </button>
                </div>

                {/* ── Corps ── */}
                <p style={{ margin: '0 0 0.4rem', fontWeight: 700, fontSize: '0.92rem' }}>{ann.title}</p>

                {/* Badges */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: ann.attachments?.length ? '0.5rem' : 0 }}>
                  {ann.recipient_count != null && (
                    <span style={{ fontSize: '0.72rem', padding: '0.1rem 0.45rem', borderRadius: 999, background: 'rgba(18,183,106,0.1)', color: '#12b76a', fontWeight: 600 }}>
                      {t('supervisor.annoncesPage.recipientCount').replace('{count}', ann.recipient_count)}
                    </span>
                  )}
                  {ann.attachments_count > 0 && (
                    <span style={{ fontSize: '0.72rem', padding: '0.1rem 0.45rem', borderRadius: 999, background: 'rgba(70,95,255,0.08)', color: '#465fff' }}>
                      {t('ui.comp.attachmentsCount', { n: ann.attachments_count })}
                    </span>
                  )}
                </div>

                {/* Barre de lecture */}
                <ReadProgress readCount={ann.read_count} recipientCount={ann.recipient_count} />

                {/* Pièces jointes */}
                {ann.attachments?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.35rem' }}>
                    {ann.attachments.map((a) => <AttachLink key={a.id} att={a} />)}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
