import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useSecretary } from '../../context/SecretaryContext';
import { apiGet } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import { dateLocale } from '../../i18n/dateLocale';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function UrgentBadge() {
  const { t } = useLanguage();
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.15rem 0.5rem', borderRadius: 99, background: '#fee2e2', color: '#dc2626', fontSize: '0.75rem', fontWeight: 700 }}>
      {t('ui.messages.urgent')}
    </span>
  );
}

const GROUP_KEYS = { parents: 'ui.secMsg.groupParents', teachers: 'ui.secMsg.groupTeachers', supervisors: 'ui.secMsg.groupSupervisors', individual: 'ui.secMsg.groupIndividual' };

const isImageFile = (filename) => /\.(png|jpe?g|gif|webp|svg)$/i.test(filename || '');

function SenderAvatar({ photo, name, size = 38 }) {
  const initials = (name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  if (photo) return <img src={photo} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />;
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: 'rgba(70,95,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.35, fontWeight: 700, color: '#465fff', flexShrink: 0 }}>
      {initials}
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  );
}

function AttachmentGrid({ attachments }) {
  const { t } = useLanguage();
  if (!attachments?.length) return null;
  const images = attachments.filter((a) => isImageFile(a.filename));
  const files  = attachments.filter((a) => !isImageFile(a.filename));
  return (
    <div style={{ marginTop: '1rem' }}>
      {images.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.6rem', marginBottom: files.length ? '0.85rem' : 0 }}>
          {images.map((att) => (
            <div key={att.id} style={{ position: 'relative', borderRadius: '0.6rem', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.1)', background: '#f0f0f4' }}>
              {/* Image cliquable → ouvrir */}
              <a href={att.file} target="_blank" rel="noreferrer" style={{ display: 'block' }}>
                <img src={att.file} alt={att.filename} style={{ width: '100%', height: 130, objectFit: 'cover', display: 'block' }} />
              </a>
              {/* Bouton télécharger */}
              <a href={att.file} download={att.filename}
                style={{ position: 'absolute', bottom: 6, insetInlineEnd: 6, display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.6rem', borderRadius: '0.4rem', background: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: '0.72rem', fontWeight: 600, textDecoration: 'none', backdropFilter: 'blur(4px)' }}>
                <DownloadIcon /> {t('common.downloadFile')}
              </a>
              {/* Nom du fichier */}
              <div style={{ padding: '0.3rem 0.45rem', background: 'rgba(0,0,0,0.04)', borderTop: '1px solid rgba(0,0,0,0.07)' }}>
                <p style={{ margin: 0, fontSize: '0.7rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--color-muted)' }}>{att.filename}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      {files.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {files.map((att) => {
            const isPdf = att.filename?.toLowerCase().endsWith('.pdf');
            return (
              <a key={att.id} href={att.file} download={att.filename} target="_blank" rel="noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', borderRadius: '0.5rem', border: '1px solid rgba(70,95,255,0.25)', background: 'rgba(70,95,255,0.05)', fontSize: '0.83rem', fontWeight: 600, textDecoration: 'none', color: '#465fff' }}>
                <span style={{ fontSize: '1.1rem' }}>{isPdf ? '📄' : '📎'}</span>
                <span style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.filename}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.72rem', background: '#465fff', color: '#fff', borderRadius: 99, padding: '0.15rem 0.5rem' }}>
                  <DownloadIcon /> {t('common.install')}
                </span>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function SecretaryMessagesPage() {
  const { school, formOptions, secretaryScope } = useSecretary();
  const { t } = useLanguage();
  const { addToast } = useToast();
  const fileRef = useRef();
  const isUniversity = school?.type === 'university';
  const isSpecialized = secretaryScope && !secretaryScope.is_general;

  const [tab, setTab] = useState('send');

  /* ── Compose state ── */
  const [subject, setSubject]           = useState('');
  const [body, setBody]                 = useState('');
  const [messageType, setMessageType]   = useState('normal');
  const [recipientGroup, setRecipientGroup] = useState('parents');
  const [attachments, setAttachments]   = useState([]);
  const [sending, setSending]           = useState(false);

  /* ── Filtres cascade école (cycle → niveau → classe) ── */
  const [msgCycles,  setMsgCycles]  = useState([]);
  const [msgLevels,  setMsgLevels]  = useState([]);
  const [msgClasses, setMsgClasses] = useState([]);
  const [msgCycleId,  setMsgCycleId]  = useState('');
  const [msgLevelId,  setMsgLevelId]  = useState('');
  const [msgClassId,  setMsgClassId]  = useState('');

  /* ── Filtres université — données ── */
  const [uniDepts,       setUniDepts]       = useState([]);
  const [uniSpecialties, setUniSpecialties] = useState([]);
  const [uniLevels,      setUniLevels]      = useState([]);
  const [uniClasses,     setUniClasses]     = useState([]);

  /* ── Filtres partagés (IDs sélectionnés) ── */
  const [departmentId, setDepartmentId] = useState('');
  const [specialtyId,  setSpecialtyId]  = useState('');

  /* Fetch cycles au montage (tous types d'école) */
  useEffect(() => {
    apiGet('/api/academics/study-cycles/').then((d) => setMsgCycles(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
  }, []);

  /* Fetch niveaux + classes en cascade pour école (non-université) */
  useEffect(() => {
    if (isUniversity || !msgCycleId) { setMsgLevels([]); setMsgLevelId(''); setMsgClasses([]); setMsgClassId(''); return; }
    apiGet(`/api/academics/levels/?cycle_id=${msgCycleId}`).then((d) => setMsgLevels(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
    setMsgLevelId(''); setMsgClasses([]); setMsgClassId('');
  }, [msgCycleId, isUniversity]);

  useEffect(() => {
    if (isUniversity || !msgLevelId) { setMsgClasses([]); setMsgClassId(''); return; }
    apiGet(`/api/academics/classes/?level_id=${msgLevelId}`).then((d) => setMsgClasses(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
    setMsgClassId('');
  }, [msgLevelId, isUniversity]);

  /* Fetch données université au montage (Cycle + Département uniquement) */
  useEffect(() => {
    if (!isUniversity) return;
    apiGet('/api/academics/university-departments/').then((d) => setUniDepts(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
  }, [isUniversity]);

  /* ── Mode individuel ── */
  const [searchGroup, setSearchGroup]         = useState('parents');
  const [searchQuery, setSearchQuery]         = useState('');
  const [searchResults, setSearchResults]     = useState([]);
  const [searchLoading, setSearchLoading]     = useState(false);
  const [selectedRecipients, setSelectedRecipients] = useState([]);

  /* ── Sent messages ── */
  const [sent, setSent]               = useState([]);
  const [loadingSent, setLoadingSent] = useState(false);
  const [sentTypeFilter, setSentTypeFilter]   = useState('');
  const [sentGroupFilter, setSentGroupFilter] = useState('');

  /* ── Inbox ── */
  const [inbox, setInbox]               = useState([]);
  const [unreadCount, setUnreadCount]   = useState(0);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [inboxTypeFilter, setInboxTypeFilter] = useState('');
  const [inboxReadFilter, setInboxReadFilter] = useState('');

  /* ── Vue détail message ── */
  const [selectedMsg, setSelectedMsg] = useState(null);

  /* ── Recherche destinataires (mode individuel) ── */
  useEffect(() => {
    if (recipientGroup !== 'individual') return;
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const p = new URLSearchParams({ group: searchGroup, q: searchQuery.trim() });
        const data = await apiGet(`/api/messaging/secretary/search-recipients/?${p}`);
        setSearchResults(data?.results || []);
      } catch { setSearchResults([]); }
      finally { setSearchLoading(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [recipientGroup, searchGroup, searchQuery]);

  const toggleRecipient = (person) => {
    setSelectedRecipients((prev) => {
      const exists = prev.find((p) => p.id === person.id);
      return exists ? prev.filter((p) => p.id !== person.id) : [...prev, person];
    });
  };

  /* ── Fetch sent ── */
  const fetchSent = useCallback(async () => {
    setLoadingSent(true);
    try {
      const p = new URLSearchParams();
      if (sentTypeFilter)  p.set('type',  sentTypeFilter);
      if (sentGroupFilter) p.set('group', sentGroupFilter);
      const data = await apiGet(`/api/messaging/secretary/${p.toString() ? `?${p}` : ''}`);
      setSent(Array.isArray(data) ? data : (data?.results || []));
    } catch { addToast(t('ui.secMsg.errLoad'), 'error'); }
    finally { setLoadingSent(false); }
  }, [sentTypeFilter, sentGroupFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Fetch inbox ── */
  const fetchInbox = useCallback(async () => {
    setLoadingInbox(true);
    try {
      const p = new URLSearchParams();
      if (inboxTypeFilter) p.set('type',    inboxTypeFilter);
      if (inboxReadFilter) p.set('is_read', inboxReadFilter);
      const data = await apiGet(`/api/messaging/inbox/${p.toString() ? `?${p}` : ''}`);
      setUnreadCount(data?.unread_count ?? 0);
      setInbox(data?.results || []);
    } catch { addToast(t('ui.secMsg.errLoad'), 'error'); }
    finally { setLoadingInbox(false); }
  }, [inboxTypeFilter, inboxReadFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (tab === 'sent')  fetchSent();  }, [tab, fetchSent]);
  useEffect(() => { if (tab === 'inbox') fetchInbox(); }, [tab, fetchInbox]);

  /* ── Send ── */
  const handleSend = async (e) => {
    e.preventDefault();
    if (!body.trim() && attachments.length === 0) { addToast(t('ui.secMsg.errEmpty'), 'error'); return; }
    if (recipientGroup === 'individual' && selectedRecipients.length === 0) { addToast(t('ui.secMsg.errNoRecipient'), 'error'); return; }
    setSending(true);
    try {
      const fd = new FormData();
      fd.append('recipient_group', recipientGroup);
      fd.append('message_type', messageType);
      if (subject.trim()) fd.append('subject', subject.trim());
      if (body.trim())    fd.append('body',    body.trim());

      if (recipientGroup === 'individual') {
        selectedRecipients.forEach((r) => fd.append('recipient_ids', r.id));
      } else {
        if (!isUniversity) {
          if (msgCycleId) fd.append('cycle_id',  msgCycleId);
          if (msgLevelId) fd.append('level_id',  msgLevelId);
          if (msgClassId) fd.append('class_id',  msgClassId);
        } else {
          if (msgCycleId)   fd.append('cycle_id',      msgCycleId);
          if (departmentId) fd.append('department_id', departmentId);
          if (specialtyId)  fd.append('specialty_id',  specialtyId);
          if (msgLevelId)   fd.append('level_id',      msgLevelId);
          if (msgClassId)   fd.append('class_id',      msgClassId);
        }
      }

      attachments.forEach((a) => fd.append('attachments', a.file));

      const res = await fetch(`${API_BASE}/api/messaging/secretary/`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('medrasty_access')}` },
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.detail || t('ui.secMsg.errSend'));

      addToast(json?.detail || t('ui.secMsg.sentTo', { n: json?.recipient_count ?? '' }));
      setSubject(''); setBody(''); setMessageType('normal'); setRecipientGroup('parents');
      setMsgCycleId(''); setMsgLevelId(''); setMsgClassId('');
      setDepartmentId(''); setSpecialtyId('');
      setUniLevels([]); setUniClasses([]); setUniSpecialties([]);
      setAttachments((prev) => { prev.forEach((a) => { if (a.previewUrl) URL.revokeObjectURL(a.previewUrl); }); return []; });
      setSelectedRecipients([]); setSearchQuery('');
      if (fileRef.current) fileRef.current.value = '';
      setTab('sent');
    } catch (err) {
      addToast(err?.message || t('ui.secMsg.errSending'), 'error');
    } finally {
      setSending(false);
    }
  };

  const isUrgent = messageType === 'urgent';

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('ui.messages.title')}</h1>
          <p className="page-header__sub">{t('ui.secMsg.subtitle')}</p>
        </div>
      </header>

      {isSpecialized && (
        <div style={{ marginBottom: '1rem', padding: '0.6rem 1rem', background: 'rgba(70,95,255,0.08)', border: '1px solid rgba(70,95,255,0.2)', borderRadius: '0.5rem', fontSize: '0.85rem', color: '#465fff' }}>
          {t('common.scope')} <strong>{secretaryScope.scope_display}</strong> {t('ui.secMsg.scopeNote')}
        </div>
      )}

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: '1.25rem' }}>
        <button type="button" className={`tabs__btn${tab === 'send' ? ' tabs__btn--active' : ''}`} onClick={() => setTab('send')}>{t('ui.secMsg.tabNew')}</button>
        <button type="button" className={`tabs__btn${tab === 'sent' ? ' tabs__btn--active' : ''}`} onClick={() => setTab('sent')}>{t('ui.secMsg.tabSent')}</button>
        <button type="button" className={`tabs__btn${tab === 'inbox' ? ' tabs__btn--active' : ''}`} onClick={() => setTab('inbox')}>
          {t('ui.secMsg.tabInbox')} {unreadCount > 0 && <span style={{ marginInlineStart: 4, background: '#dc2626', color: '#fff', borderRadius: 99, padding: '0 6px', fontSize: '0.72rem', fontWeight: 700 }}>{unreadCount}</span>}
        </button>
      </div>

      {/* ── Compose ── */}
      {tab === 'send' && (
        <GlassCard style={{ maxWidth: 680 }}>
          <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {/* Type de destinataire */}
            <div>
              <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-muted)', marginBottom: '0.5rem' }}>{t('ui.secMsg.recipients')}</p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {['parents', 'teachers', 'supervisors', 'individual'].map((g) => (
                  <button key={g} type="button"
                    className={`chip${recipientGroup === g ? ' chip--active' : ''}`}
                    onClick={() => { setRecipientGroup(g); setSelectedRecipients([]); setSearchQuery(''); }}
                  >
                    {t(GROUP_KEYS[g])}
                  </button>
                ))}
              </div>
            </div>

            {/* Mode individuel — recherche */}
            {recipientGroup === 'individual' && (
              <div style={{ border: '1px solid rgba(70,95,255,0.2)', borderRadius: '0.6rem', padding: '1rem', background: 'rgba(70,95,255,0.02)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>

                {/* Rôle */}
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {[{ value: 'parents', label: t('ui.secMsg.groupParents') }, { value: 'teachers', label: t('ui.secMsg.groupTeachers') }, { value: 'supervisors', label: t('ui.secMsg.groupSupervisors') }].map((g) => (
                    <button key={g.value} type="button"
                      onClick={() => { setSearchGroup(g.value); setSearchResults([]); setSearchQuery(''); }}
                      style={{
                        padding: '0.35rem 0.9rem', borderRadius: 99, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', border: '1.5px solid',
                        borderColor: searchGroup === g.value ? '#465fff' : 'rgba(0,0,0,0.15)',
                        background: searchGroup === g.value ? 'rgba(70,95,255,0.12)' : 'transparent',
                        color: searchGroup === g.value ? '#465fff' : 'var(--color-muted)',
                        transition: 'all 0.15s',
                      }}
                    >{g.label}</button>
                  ))}
                </div>

                {/* Champ de recherche */}
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', insetInlineStart: '0.75rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.9rem', pointerEvents: 'none' }}>🔍</span>
                  <input
                    className="search-input"
                    style={{ width: '100%', paddingInlineStart: '2.2rem', boxSizing: 'border-box' }}
                    placeholder={t('ui.search.byNameOrPhone')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoComplete="off"
                  />
                  {searchLoading && (
                    <span style={{ position: 'absolute', insetInlineEnd: '0.75rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem', color: 'var(--color-muted)' }}>…</span>
                  )}
                </div>

                {/* Résultats */}
                {searchResults.length > 0 && (
                  <div style={{ maxHeight: 240, overflowY: 'auto', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '0.5rem', background: 'var(--color-surface, #fff)' }}>
                    {searchResults.map((r) => {
                      const selected = selectedRecipients.some((p) => p.id === r.id);
                      return (
                        <label key={r.id} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '0.6rem 0.85rem', cursor: 'pointer', background: selected ? 'rgba(70,95,255,0.06)' : 'transparent', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                          <input type="checkbox" checked={selected} onChange={() => toggleRecipient(r)} style={{ width: 16, height: 16, accentColor: '#465fff', flexShrink: 0 }} />
                          {r.photo
                            ? <img src={r.photo} alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                            : <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(70,95,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.82rem', fontWeight: 700, color: '#465fff', flexShrink: 0 }}>{(r.full_name || '?')[0].toUpperCase()}</div>
                          }
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: selected ? 600 : 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.full_name}</p>
                            {r.phone && <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--color-muted)' }}>📞 {r.phone}</p>}
                          </div>
                          {selected && <span style={{ fontSize: '0.8rem', color: '#465fff', fontWeight: 700, flexShrink: 0 }}>✓</span>}
                        </label>
                      );
                    })}
                  </div>
                )}
                {!searchLoading && searchQuery.trim() && searchResults.length === 0 && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--color-muted)', textAlign: 'center', padding: '0.4rem 0' }}>{t('ui.secMsg.noResultFor', { q: searchQuery })}</p>
                )}

                {/* Tags sélectionnés */}
                {selectedRecipients.length > 0 && (
                  <div>
                    <p style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--color-muted)', marginBottom: '0.4rem' }}>
                      {t('ui.secMsg.selectedCount', { n: selectedRecipients.length })}
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {selectedRecipients.map((r) => (
                        <span key={r.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.6rem', background: 'rgba(70,95,255,0.1)', border: '1px solid rgba(70,95,255,0.25)', borderRadius: 99, fontSize: '0.8rem', color: '#465fff', fontWeight: 500 }}>
                          {r.full_name}
                          <button type="button" onClick={() => toggleRecipient(r)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#465fff', padding: '0 0 0 2px', lineHeight: 1, fontSize: '1rem' }}>×</button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Filtres groupe */}
            {recipientGroup !== 'individual' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>

                {/* École (non-université) : cascade cycle → niveau → classe */}
                {!isUniversity && (recipientGroup === 'parents' || recipientGroup === 'teachers') && (
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <label className="field" style={{ flex: '1 1 150px', minWidth: 0 }}>
                      <span>{t('ui.secMsg.cycleOpt')}</span>
                      <select value={msgCycleId} onChange={(e) => setMsgCycleId(e.target.value)} className="search-input">
                        <option value="">{t('ui.secMsg.wholeSchool')}</option>
                        {msgCycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </label>
                    {msgCycleId && (
                      <label className="field" style={{ flex: '1 1 150px', minWidth: 0 }}>
                        <span>{t('ui.secMsg.levelOpt')}</span>
                        <select value={msgLevelId} onChange={(e) => setMsgLevelId(e.target.value)} className="search-input">
                          <option value="">{t('ui.secMsg.allLevels')}</option>
                          {msgLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                        </select>
                      </label>
                    )}
                    {msgLevelId && (
                      <label className="field" style={{ flex: '1 1 150px', minWidth: 0 }}>
                        <span>{t('ui.secMsg.classOpt')}</span>
                        <select value={msgClassId} onChange={(e) => setMsgClassId(e.target.value)} className="search-input">
                          <option value="">{t('ui.secMsg.allClasses')}</option>
                          {msgClasses.map((cl) => <option key={cl.id} value={cl.id}>{cl.name}</option>)}
                        </select>
                      </label>
                    )}
                  </div>
                )}

                {/* Université : cascade dans les onChange */}
                {isUniversity && (
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>

                    {/* Cycle — chargé au montage */}
                    <label className="field" style={{ flex: '1 1 140px', minWidth: 0 }}>
                      <span>{t('ui.secMsg.cycleOpt')}</span>
                      <select value={msgCycleId} className="search-input"
                        onChange={(e) => {
                          const id = e.target.value;
                          setMsgCycleId(id);
                          setMsgLevelId(''); setMsgClassId('');
                          setDepartmentId(''); setSpecialtyId('');
                          setUniLevels([]); setUniClasses([]); setUniSpecialties([]);
                          if (!id) return;
                          apiGet(`/api/academics/levels/?cycle_id=${id}`).then((d) => setUniLevels(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
                          apiGet(`/api/academics/classes/?cycle_id=${id}`).then((d) => setUniClasses(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
                        }}>
                        <option value="">{t('ui.secMsg.allCycles')}</option>
                        {msgCycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </label>

                    {/* Département — chargé au montage */}
                    <label className="field" style={{ flex: '1 1 140px', minWidth: 0 }}>
                      <span>{t('ui.secMsg.deptOpt')}</span>
                      <select value={departmentId} className="search-input"
                        onChange={(e) => {
                          const id = e.target.value;
                          setDepartmentId(id);
                          setSpecialtyId(''); setUniSpecialties([]);
                          setMsgClassId(''); setUniClasses([]);
                          if (!id) return;
                          apiGet(`/api/academics/department-specialties/?department_id=${id}`).then((d) => setUniSpecialties(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
                        }}>
                        <option value="">{t('common.all')}</option>
                        {uniDepts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </label>

                    {/* Spécialité — visible après sélection département */}
                    {departmentId && (
                      <label className="field" style={{ flex: '1 1 140px', minWidth: 0 }}>
                        <span>{t('ui.secMsg.specialtyOpt')}</span>
                        <select value={specialtyId} className="search-input"
                          onChange={(e) => {
                            const id = e.target.value;
                            setSpecialtyId(id);
                            setMsgClassId(''); setUniClasses([]);
                            if (!id) return;
                            apiGet(`/api/academics/classes/?specialty_id=${id}`).then((d) => setUniClasses(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
                          }}>
                          <option value="">{t('common.allFem')}</option>
                          {uniSpecialties.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </label>
                    )}

                    {/* Niveau — visible après sélection cycle */}
                    {msgCycleId && uniLevels.length > 0 && (
                      <label className="field" style={{ flex: '1 1 140px', minWidth: 0 }}>
                        <span>{t('ui.secMsg.levelOpt')}</span>
                        <select value={msgLevelId} className="search-input"
                          onChange={(e) => {
                            const id = e.target.value;
                            setMsgLevelId(id);
                            setMsgClassId(''); setUniClasses([]);
                            if (id) {
                              apiGet(`/api/academics/classes/?cycle_id=${msgCycleId}&level_id=${id}`).then((d) => setUniClasses(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
                            } else {
                              apiGet(`/api/academics/classes/?cycle_id=${msgCycleId}`).then((d) => setUniClasses(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
                            }
                          }}>
                          <option value="">{t('ui.secMsg.allLevels')}</option>
                          {uniLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                        </select>
                      </label>
                    )}

                    {/* Classe — visible quand des classes sont chargées */}
                    {uniClasses.length > 0 && (
                      <label className="field" style={{ flex: '1 1 140px', minWidth: 0 }}>
                        <span>{t('ui.secMsg.classOpt')}</span>
                        <select value={msgClassId} onChange={(e) => setMsgClassId(e.target.value)} className="search-input">
                          <option value="">{t('ui.secMsg.allClasses')}</option>
                          {uniClasses.map((cl) => <option key={cl.id} value={cl.id}>{cl.name}</option>)}
                        </select>
                      </label>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Sujet */}
            <label className="field">
              <span>{t('common.subject')}</span>
              <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={t('ui.secMsg.subjectPlaceholder')} />
            </label>

            {/* Corps */}
            <label className="field">
              <span>{t('common.message')}</span>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder={t('ui.secMsg.bodyPlaceholder')} style={{ resize: 'vertical', padding: '0.55rem 0.75rem', borderRadius: '0.5rem', border: '1px solid rgba(0,0,0,0.15)', background: 'transparent', fontSize: '0.9rem', width: '100%', boxSizing: 'border-box' }} />
            </label>

            {/* Type */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {['normal', 'urgent'].map((type) => (
                <button key={type} type="button"
                  className={`chip${messageType === type ? ' chip--active' : ''}`}
                  onClick={() => setMessageType(type)}
                  style={type === 'urgent' && messageType === 'urgent' ? { background: 'rgba(220,38,38,0.12)', color: '#dc2626', borderColor: 'rgba(220,38,38,0.3)' } : {}}
                >
                  {type === 'urgent' ? t('ui.messages.urgent') : t('common.normal')}
                </button>
              ))}
            </div>

            {/* Pièces jointes */}
            <div className="field">
              <span>{t('ui.secMsg.attachmentsOpt')}</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {/* Bouton ajouter */}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 1rem', borderRadius: '0.5rem', border: '1.5px dashed rgba(70,95,255,0.35)', background: 'rgba(70,95,255,0.04)', color: '#465fff', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  {t('ui.secMsg.addFiles')}
                </button>
                <input
                  type="file" ref={fileRef} multiple hidden
                  onChange={(e) => {
                    const newFiles = Array.from(e.target.files);
                    setAttachments((prev) => {
                      const existing = new Set(prev.map((a) => a.file.name + a.file.size));
                      const toAdd = newFiles
                        .filter((f) => !existing.has(f.name + f.size))
                        .map((f) => ({
                          file: f,
                          previewUrl: /\.(png|jpe?g|gif|webp|svg)$/i.test(f.name) ? URL.createObjectURL(f) : null,
                        }));
                      return [...prev, ...toAdd];
                    });
                    e.target.value = '';
                  }}
                />

                {/* Aperçu des fichiers */}
                {attachments.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '0.6rem' }}>
                    {attachments.map((a, i) => {
                      const isPdf = a.file.name.toLowerCase().endsWith('.pdf');
                      const sizeKb = (a.file.size / 1024).toFixed(0);
                      const removeAtt = () => {
                        if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
                        setAttachments((prev) => prev.filter((_, idx) => idx !== i));
                      };
                      return (
                        <div key={i} style={{ position: 'relative', borderRadius: '0.6rem', border: '1px solid rgba(0,0,0,0.1)', overflow: 'hidden', background: 'var(--color-surface,#f9f9fb)' }}>
                          {/* Bouton supprimer */}
                          <button type="button" onClick={removeAtt}
                            style={{ position: 'absolute', top: 4, insetInlineEnd: 4, zIndex: 2, width: 20, height: 20, borderRadius: '50%', border: 'none', background: 'rgba(220,38,38,0.85)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', lineHeight: 1, padding: 0 }}>
                            ×
                          </button>

                          {/* Image ou icône */}
                          {a.previewUrl ? (
                            <img src={a.previewUrl} alt={a.file.name} style={{ width: '100%', height: 90, objectFit: 'cover', display: 'block' }} />
                          ) : (
                            <div style={{ height: 90, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.2rem' }}>
                              {isPdf ? '📄' : '📎'}
                            </div>
                          )}

                          {/* Nom + taille */}
                          <div style={{ padding: '0.3rem 0.4rem', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                            <p style={{ margin: 0, fontSize: '0.72rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.file.name}</p>
                            <p style={{ margin: 0, fontSize: '0.68rem', color: 'var(--color-muted)' }}>{sizeKb} Ko</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <button type="submit" className="btn btn--primary" disabled={sending} style={{ alignSelf: 'flex-start', background: isUrgent ? '#dc2626' : undefined }}>
              {sending ? t('ui.secMsg.sending') : (isUrgent ? t('ui.secMsg.sendUrgent') : t('ui.secMsg.send'))}
            </button>
          </form>
        </GlassCard>
      )}

      {/* ── Vue détail message ── */}
      {selectedMsg && (
        <GlassCard style={{ maxWidth: 720 }}>
          <button type="button" onClick={() => setSelectedMsg(null)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginBottom: '1.25rem', background: 'none', border: 'none', cursor: 'pointer', color: '#465fff', fontWeight: 600, fontSize: '0.88rem', padding: 0 }}>
            <span className="dir-flip">←</span> {t('common.back')}
          </button>

          {/* En-tête expéditeur */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.1rem' }}>
            <SenderAvatar photo={selectedMsg.sender_photo} name={selectedMsg.sender_name} size={46} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.97rem' }}>{selectedMsg.sender_name || t('ui.secMsg.secretary')}</p>
              {selectedMsg.sender_role && (
                <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--color-muted)', textTransform: 'capitalize' }}>{selectedMsg.sender_role}</p>
              )}
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>{fmtDate(selectedMsg.created_at)}</span>
          </div>

          {/* Titre du message — grand, sous le rôle */}
          <h2 style={{ margin: '0 0 0.55rem', fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.25 }}>
            {selectedMsg.subject || t('ui.messages.noSubject')}
          </h2>

          {/* Badges destinataires */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {selectedMsg.message_type === 'urgent' && <UrgentBadge />}
            {selectedMsg.recipient_group && (
              <span style={{ fontSize: '0.76rem', padding: '0.18rem 0.55rem', borderRadius: 99, background: 'rgba(70,95,255,0.1)', color: '#465fff', fontWeight: 700 }}>
                {GROUP_KEYS[selectedMsg.recipient_group] ? t(GROUP_KEYS[selectedMsg.recipient_group]) : selectedMsg.recipient_group}
              </span>
            )}
            {selectedMsg.recipient_count != null && (
              <span style={{ fontSize: '0.76rem', color: 'var(--color-muted)' }}>
                {selectedMsg.recipient_count} dest. · {selectedMsg.read_count ?? 0} lu(s)
              </span>
            )}
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid rgba(0,0,0,0.08)', margin: '0 0 1.1rem' }} />

          {/* Corps complet */}
          {selectedMsg.body && (
            <p style={{ margin: '0 0 1rem', fontSize: '0.93rem', lineHeight: 1.75, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', color: 'var(--text-primary)' }}>
              {selectedMsg.body}
            </p>
          )}

          {/* Pièces jointes : images affichées + fichiers téléchargeables */}
          <AttachmentGrid attachments={selectedMsg.attachments} />
        </GlassCard>
      )}

      {/* ── Sent ── */}
      {tab === 'sent' && !selectedMsg && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <GlassCard style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <select className="search-input" style={{ minWidth: 140 }} value={sentTypeFilter} onChange={(e) => setSentTypeFilter(e.target.value)}>
              <option value="">{t('common.allTypes')}</option>
              <option value="urgent">{t('common.urgent')}</option>
              <option value="normal">{t('common.normal')}</option>
            </select>
            <select className="search-input" style={{ minWidth: 160 }} value={sentGroupFilter} onChange={(e) => setSentGroupFilter(e.target.value)}>
              <option value="">{t('ui.secMsg.allGroups')}</option>
              <option value="parents">{t('ui.secMsg.groupParents')}</option>
              <option value="teachers">{t('ui.secMsg.groupTeachers')}</option>
              <option value="supervisors">{t('ui.secMsg.groupSupervisors')}</option>
              <option value="individual">{t('ui.secMsg.groupIndividual')}</option>
            </select>
          </GlassCard>

          <GlassCard>
            {loadingSent ? <p style={{ color: 'var(--color-muted)' }}>{t('common.loadingShort')}</p>
            : sent.length === 0 ? <p style={{ color: 'var(--color-muted)', textAlign: 'center', padding: '2.5rem 0' }}>{t('ui.secMsg.noneSent')}</p>
            : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {sent.map((msg, idx) => {
                  const urgent = msg.message_type === 'urgent';
                  return (
                    <div key={msg.id} onClick={() => setSelectedMsg(msg)}
                      style={{ display: 'flex', gap: '0.85rem', padding: '0.9rem 1rem', cursor: 'pointer', borderBottom: idx < sent.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none', borderInlineStart: `3px solid ${urgent ? '#dc2626' : '#465fff'}`, transition: 'background 0.12s' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(70,95,255,0.04)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <SenderAvatar photo={msg.sender_photo} name={msg.sender_name} size={40} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{msg.subject || t('ui.messages.noSubject')}</span>
                          {urgent && <UrgentBadge />}
                          {msg.recipient_group && (
                            <span style={{ fontSize: '0.72rem', padding: '0.1rem 0.4rem', borderRadius: 99, background: 'rgba(70,95,255,0.1)', color: '#465fff', fontWeight: 600 }}>
                              {GROUP_KEYS[msg.recipient_group] ? t(GROUP_KEYS[msg.recipient_group]) : msg.recipient_group}
                            </span>
                          )}
                        </div>
                        {msg.body && (
                          <p style={{ margin: '0 0 0.25rem', fontSize: '0.83rem', color: 'var(--color-muted)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                            {msg.body}
                          </p>
                        )}
                        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.73rem', color: 'var(--color-muted)' }}>
                          <span>{fmtDate(msg.created_at)}</span>
                          {msg.recipient_count != null && <span>{msg.recipient_count} dest. · {msg.read_count ?? 0} lu(s)</span>}
                          {msg.attachments?.length > 0 && <span>📎 {t('ui.secMsg.files', { n: msg.attachments.length })}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* ── Inbox ── */}
      {tab === 'inbox' && !selectedMsg && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <GlassCard style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <select className="search-input" style={{ minWidth: 140 }} value={inboxTypeFilter} onChange={(e) => setInboxTypeFilter(e.target.value)}>
              <option value="">{t('common.allTypes')}</option>
              <option value="urgent">{t('common.urgent')}</option>
              <option value="normal">{t('common.normal')}</option>
            </select>
            <select className="search-input" style={{ minWidth: 160 }} value={inboxReadFilter} onChange={(e) => setInboxReadFilter(e.target.value)}>
              <option value="">{t('common.all')}</option>
              <option value="false">{t('common.unread')}</option>
              <option value="true">{t('common.read')}</option>
            </select>
          </GlassCard>

          <GlassCard>
            {loadingInbox ? <p style={{ color: 'var(--color-muted)' }}>{t('common.loadingShort')}</p>
            : inbox.length === 0 ? <p style={{ color: 'var(--color-muted)', textAlign: 'center', padding: '2.5rem 0' }}>{t('ui.secMsg.noneReceived')}</p>
            : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {inbox.map((msg, idx) => {
                  const urgent = msg.message_type === 'urgent';
                  const openMsg = async () => {
                    if (!msg.is_read) {
                      try {
                        await apiGet(`/api/messaging/inbox/${msg.id}/`);
                        setInbox((p) => p.map((m) => m.id === msg.id ? { ...m, is_read: true } : m));
                        setUnreadCount((n) => Math.max(0, n - 1));
                      } catch {}
                    }
                    setSelectedMsg(msg);
                  };
                  return (
                    <div key={msg.id} onClick={openMsg}
                      style={{ display: 'flex', gap: '0.85rem', padding: '0.9rem 1rem', cursor: 'pointer', borderBottom: idx < inbox.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none', borderInlineStart: `3px solid ${urgent ? '#dc2626' : (msg.is_read ? 'transparent' : '#465fff')}`, transition: 'background 0.12s' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(70,95,255,0.04)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <SenderAvatar photo={msg.sender_photo} name={msg.sender_name} size={40} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                          {!msg.is_read && <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#465fff', flexShrink: 0 }} />}
                          <span style={{ fontWeight: msg.is_read ? 500 : 700, fontSize: '0.9rem', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{msg.subject || t('ui.messages.noSubject')}</span>
                          {urgent && <UrgentBadge />}
                        </div>
                        {msg.sender_name && <p style={{ margin: '0 0 0.15rem', fontSize: '0.76rem', color: 'var(--color-muted)' }}>{msg.sender_name}</p>}
                        {msg.body && (
                          <p style={{ margin: '0 0 0.25rem', fontSize: '0.83rem', color: 'var(--color-muted)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                            {msg.body}
                          </p>
                        )}
                        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.73rem', color: 'var(--color-muted)' }}>
                          <span>{fmtDate(msg.created_at)}</span>
                          {msg.attachments?.length > 0 && <span>📎 {t('ui.secMsg.files', { n: msg.attachments.length })}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  );
}
