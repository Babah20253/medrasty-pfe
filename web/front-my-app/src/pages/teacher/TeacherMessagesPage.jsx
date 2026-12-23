import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';
import { apiUpload, apiGet, apiDelete } from '../../utils/api';
import { dateLocale } from '../../i18n/dateLocale';

/* ────────────────── icônes ────────────────── */
const IconSend = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);
const IconDownload = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);
const PdfSvg = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
    <line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="12" y2="17" />
  </svg>
);
const PdfSmall = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
  </svg>
);
const ImgSmall = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#3182ce" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
  </svg>
);

/* ────────────────── prévisualisation d'un fichier ────────────────── */
function FilePreview({ entry, onRemove }) {
  const { t } = useLanguage();
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>

      {entry.type === 'image' ? (
        /* ── miniature image ── */
        <img
          src={entry.url}
          alt={entry.name}
          style={{
            width: 100, height: 100,
            objectFit: 'cover',
            borderRadius: 10,
            border: '2px solid rgba(49,130,206,0.35)',
            display: 'block',
          }}
        />
      ) : (
        /* ── carte PDF ── */
        <div style={{
          width: 100, height: 100,
          borderRadius: 10,
          border: '2px solid rgba(229,62,62,0.35)',
          background: 'rgba(229,62,62,0.06)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 6, padding: '0 8px', boxSizing: 'border-box',
        }}>
          <PdfSvg />
          <span style={{
            fontSize: '0.62rem', color: '#c53030', fontWeight: 600,
            textAlign: 'center', wordBreak: 'break-all',
            lineHeight: 1.2, maxHeight: 30, overflow: 'hidden',
            width: '100%',
          }}>
            {entry.name}
          </span>
        </div>
      )}

      {/* bouton × supprimer */}
      <button
        type="button"
        onClick={onRemove}
        style={{
          position: 'absolute', top: -7, insetInlineEnd: -7,
          width: 20, height: 20, borderRadius: '50%',
          background: '#e53e3e', border: '2px solid #fff',
          color: '#fff', fontSize: '0.8rem', fontWeight: 800,
          lineHeight: 1, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 0, zIndex: 1,
        }}
        title={t('common.delete')}
      >×</button>
    </div>
  );
}

/* ────────────────── lien téléchargeable dans les messages envoyés ────────────────── */
function AttachmentLink({ att }) {
  const isPdf = att.type === 'pdf' || att.name?.toLowerCase().endsWith('.pdf');
  return (
    <a
      href={att.url} download={att.name} target="_blank" rel="noreferrer"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
        padding: '0.28rem 0.6rem',
        background: isPdf ? 'rgba(229,62,62,0.07)' : 'rgba(49,130,206,0.07)',
        border: `1px solid ${isPdf ? 'rgba(229,62,62,0.25)' : 'rgba(49,130,206,0.25)'}`,
        borderRadius: 6, fontSize: '0.76rem',
        textDecoration: 'none', color: 'var(--text-primary)',
      }}
    >
      {isPdf ? <PdfSmall /> : <ImgSmall />}
      <span style={{ maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.name}</span>
      <IconDownload />
    </a>
  );
}

/* ── Barre de lecture ── */
function ReadProgress({ readCount, recipientCount, label }) {
  if (!recipientCount) return null;
  const read = readCount ?? 0;
  const pct  = Math.min(100, Math.round((read / recipientCount) * 100));
  const color = pct >= 75 ? '#12b76a' : pct >= 40 ? '#f79009' : '#e53e3e';
  return (
    <div style={{ marginTop: '0.65rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          {label.replace('{read}', read).replace('{total}', recipientCount)}
        </span>
        <span style={{ fontSize: '0.74rem', fontWeight: 700, color }}>{pct}%</span>
      </div>
      <div style={{ height: 5, borderRadius: 99, background: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  );
}

/* ────────────────── page principale ────────────────── */
export default function TeacherMessagesPage() {
  const { assignments } = useTeacher();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const docRef = useRef(null);
  const imgRef = useRef(null);

  /* ── Onglet actif ── */
  const [activeTab, setActiveTab] = useState('send'); // 'send' | 'inbox'

  /* ── Inbox secrétaire ── */
  const [inbox, setInbox]             = useState([]);
  const [loadingInbox, setLoadingInbox] = useState(false);

  useEffect(() => {
    if (activeTab !== 'inbox') return;
    setLoadingInbox(true);
    apiGet('/api/messaging/inbox/')
      .then((data) => setInbox(data?.results || (Array.isArray(data) ? data : [])))
      .catch(() => {})
      .finally(() => setLoadingInbox(false));
  }, [activeTab]);

  const inboxUnread = inbox.filter((m) => !m.is_read).length;

  const markInboxRead = async (id) => {
    const msg = inbox.find((m) => m.id === id);
    if (!msg || msg.is_read) return;
    try {
      await apiGet(`/api/messaging/inbox/${id}/`);
      setInbox((prev) => prev.map((m) => m.id === id ? { ...m, is_read: true } : m));
    } catch (_) {}
  };

  /* classes et matières uniques tirées des affectations */
  const classes = useMemo(() => {
    const map = {};
    assignments.forEach((a) => {
      if (a.class_id && !map[a.class_id])
        map[a.class_id] = { id: a.class_id, name: a.class_name };
    });
    return Object.values(map);
  }, [assignments]);

  const subjects = useMemo(() => {
    const map = {};
    assignments.forEach((a) => {
      if (a.subject_id && !map[a.subject_id])
        map[a.subject_id] = { id: a.subject_id, name: a.subject_name };
    });
    return Object.values(map);
  }, [assignments]);

  /* état formulaire */
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [subjectId, setSubjectId]             = useState('');
  const [title, setTitle]                     = useState('');
  const [text, setText]                       = useState('');

  /*
   * Chaque entrée = { id, file, url, name, type }
   * url est créé UNE SEULE FOIS via URL.createObjectURL au moment de l'ajout.
   * type = 'pdf' | 'image'
   */
  const [files, setFiles] = useState([]);

  const [sending, setSending]   = useState(false);
  const [errors, setErrors]     = useState({});
  const [sent, setSent]         = useState([]);
  const [loadingSent, setLoadingSent] = useState(true);
  // id du message en attente de confirmation de suppression
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  /* chargement initial des messages envoyés */
  useEffect(() => {
    apiGet('/api/notifications/teacher-messages/')
      .then((data) => setSent(Array.isArray(data) ? data : []))
      .catch(() => setSent([]))
      .finally(() => setLoadingSent(false));
  }, []);

  /* helpers */
  const toggleClass = (id) =>
    setSelectedClasses((p) => p.includes(id) ? p.filter((c) => c !== id) : [...p, id]);

  const addFiles = (rawFiles, type) => {
    const entries = Array.from(rawFiles).map((f) => ({
      id: `${Date.now()}-${Math.random()}`,
      file: f,
      url: URL.createObjectURL(f),
      name: f.name,
      type,
    }));
    setFiles((prev) => [...prev, ...entries]);
  };

  const onAddDocs = (e) => { addFiles(e.target.files, 'pdf');   e.target.value = ''; };
  const onAddImgs = (e) => { addFiles(e.target.files, 'image'); e.target.value = ''; };
  const removeFile = (id) => setFiles((prev) => prev.filter((f) => f.id !== id));

  const canSend =
    selectedClasses.length > 0 &&
    title.trim() &&
    (text.trim() || files.length > 0);

  /* envoi */
  const handleSend = async (e) => {
    e.preventDefault();
    if (!canSend) return;
    setErrors({});
    setSending(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('message', text.trim());
      selectedClasses.forEach((id) => fd.append('class_ids', id));
      if (subjectId) fd.append('structured_subject_id', subjectId);
      files.forEach((f) =>
        fd.append(f.type === 'pdf' ? 'documents' : 'images', f.file)
      );

      const res = await apiUpload('/api/notifications/teacher-messages/', fd, 'POST');

      addToast(t('teacher.messagesPage.toastSent').replace('{count}', res.recipient_count));

      /* affichage optimiste (format API) */
      setSent((prev) => [{
        id: res.id || Date.now(),
        title: res.title,
        message: text.trim(),
        subject_name: subjects.find((s) => String(s.id) === subjectId)?.name || '',
        recipient_count: res.recipient_count,
        read_count: res.read_count ?? 0,
        created_at: res.created_at || new Date().toISOString(),
        _classNames: selectedClasses.map((id) => classes.find((c) => c.id === id)?.name).join(', '),
        attachments: files.map((f) => ({ id: f.id, name: f.name, type: f.type, url: f.url })),
      }, ...prev]);

      /* reset formulaire */
      setTitle('');
      setText('');
      setSelectedClasses([]);
      setSubjectId('');
      setFiles([]);
    } catch (err) {
      if (err?.data && typeof err.data === 'object') {
        setErrors(err.data);
        const first = Object.values(err.data)[0];
        addToast(Array.isArray(first) ? first[0] : String(first), 'error');
      } else {
        addToast(err?.message || t('teacher.messagesPage.errorSend'), 'error');
      }
    } finally {
      setSending(false);
    }
  };

  /* ── Suppression d'un message ── */
  const handleDelete = async (id) => {
    setDeleting(true);
    try {
      await apiDelete(`/api/notifications/teacher-messages/${id}/`);
      setSent((prev) => prev.filter((m) => m.id !== id));
      addToast(t('teacher.messagesPage.toastDeleted'));
    } catch (err) {
      addToast(err?.message || t('teacher.messagesPage.errorDelete'), 'error');
    } finally {
      setDeleting(false);
      setConfirmDeleteId(null);
    }
  };

  /* ────────────────── rendu ────────────────── */
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('teacher.messagesPage.title')}</h1>
          <p className="page-header__sub">
            {t('teacher.messagesPage.subtitle')}
          </p>
        </div>
      </header>

      {/* ── Tabs ── */}
      <div className="tabs" style={{ marginBottom: '1.25rem' }}>
        <button type="button" className={`tabs__btn${activeTab === 'send' ? ' tabs__btn--active' : ''}`} onClick={() => setActiveTab('send')}>
          {t('ui.teacherMsg.tabSend')}
        </button>
        <button type="button" className={`tabs__btn${activeTab === 'inbox' ? ' tabs__btn--active' : ''}`} onClick={() => setActiveTab('inbox')}>
          {t('ui.teacherMsg.tabInbox')}
          {inboxUnread > 0 && <span style={{ marginInlineStart: 4, background: '#dc2626', color: '#fff', borderRadius: 99, padding: '0 6px', fontSize: '0.72rem', fontWeight: 700 }}>{inboxUnread}</span>}
        </button>
      </div>

      {/* ── Inbox secrétaire ── */}
      {activeTab === 'inbox' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {loadingInbox ? (
            <GlassCard><p style={{ color: 'var(--text-muted)' }}>{t('common.loadingShort')}</p></GlassCard>
          ) : inbox.length === 0 ? (
            <GlassCard><p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2.5rem 0' }}>{t('ui.teacherMsg.noInbox')}</p></GlassCard>
          ) : (
            inbox.map((msg) => {
              const urgent = msg.message_type === 'urgent';
              return (
                <GlassCard
                  key={msg.id}
                  style={{ padding: '1rem 1.25rem', borderInlineStart: `3px solid ${urgent ? '#dc2626' : (msg.is_read ? 'transparent' : 'var(--color-primary,#465fff)')}`, cursor: !msg.is_read ? 'pointer' : 'default' }}
                  onClick={() => markInboxRead(msg.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.3rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {!msg.is_read && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-primary,#465fff)', flexShrink: 0 }} />}
                      <span style={{ fontWeight: msg.is_read ? 500 : 700, fontSize: '0.92rem' }}>{msg.subject}</span>
                      {urgent && <span style={{ padding: '0.1rem 0.45rem', borderRadius: 99, background: '#fee2e2', color: '#dc2626', fontSize: '0.72rem', fontWeight: 700 }}>{t('ui.messages.urgent')}</span>}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {msg.created_at ? new Date(msg.created_at).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                  {msg.sender_name && <p style={{ margin: '0 0 0.3rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>De : {msg.sender_name}</p>}
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{msg.body}</p>
                </GlassCard>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'send' && (<>
      {/* ═══════ Formulaire ═══════ */}
      <GlassCard style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.25rem' }}>{t('teacher.messagesPage.newMessage')}</h2>
        <form onSubmit={handleSend}>

          {/* Classes */}
          <div style={{ marginBottom: '1.1rem' }}>
            <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
              {t('teacher.messagesPage.recipientClasses')} <span style={{ color: '#e53e3e' }}>*</span>
            </p>
            {classes.length === 0
              ? <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('teacher.messagesPage.noClassAssigned')}</p>
              : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {classes.map((c) => {
                    const on = selectedClasses.includes(c.id);
                    return (
                      <button
                        key={c.id} type="button"
                        onClick={() => toggleClass(c.id)}
                        style={{
                          padding: '0.28rem 0.75rem', borderRadius: 999,
                          border: `2px solid ${on ? 'var(--color-primary,#465fff)' : 'var(--border-color,rgba(0,0,0,0.15))'}`,
                          background: on ? 'var(--color-primary,#465fff)' : 'transparent',
                          color: on ? '#fff' : 'var(--text-primary)',
                          fontWeight: on ? 600 : 400, fontSize: '0.81rem', cursor: 'pointer',
                        }}
                      >{c.name}</button>
                    );
                  })}
                </div>
              )}
            {errors.class_ids && <p style={{ color: '#e53e3e', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.class_ids}</p>}
          </div>

          {/* Titre */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
              {t('teacher.messagesPage.labelTitle')} <span style={{ color: '#e53e3e' }}>*</span>
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('teacher.messagesPage.placeholderTitle')}
              style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid var(--border-color,rgba(0,0,0,0.15))', background: 'var(--surface,#fff)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          {/* Matière optionnelle */}
          {subjects.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                {t('teacher.messagesPage.labelSubject')} <span style={{ fontSize: '0.75rem', fontWeight: 400 }}>{t('teacher.messagesPage.subjectOptional')}</span>
              </label>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="search-input" style={{ minWidth: 200 }}>
                <option value="">—</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}

          {/* Message */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
              {t('teacher.messagesPage.labelMessage')} <span style={{ fontSize: '0.75rem', fontWeight: 400 }}>{t('teacher.messagesPage.messageOptional')}</span>
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('teacher.messagesPage.placeholderMessage')}
              rows={4}
              style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: 8, border: '1px solid var(--border-color,rgba(0,0,0,0.15))', background: 'var(--surface,#fff)', color: 'var(--text-primary)', fontSize: '0.88rem', resize: 'vertical', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          {/* ── Pièces jointes ── */}
          <div style={{ marginBottom: '1.25rem' }}>
            <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.6rem' }}>
              {t('teacher.messagesPage.labelAttachments')} <span style={{ fontSize: '0.75rem', fontWeight: 400 }}>{t('teacher.messagesPage.messageOptional')}</span>
            </p>

            {/* boutons d'ajout */}
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <input ref={docRef} type="file" multiple accept=".pdf" onChange={onAddDocs} style={{ display: 'none' }} />
              <button type="button" className="btn btn--ghost btn--sm"
                onClick={() => docRef.current?.click()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <PdfSmall /> {t('teacher.messagesPage.btnAddPdf')}
              </button>

              <input ref={imgRef} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={onAddImgs} style={{ display: 'none' }} />
              <button type="button" className="btn btn--ghost btn--sm"
                onClick={() => imgRef.current?.click()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <ImgSmall /> {t('teacher.messagesPage.btnAddImages')}
              </button>
            </div>

            {/* ── zone de prévisualisation ── */}
            {files.length > 0 && (
              <div style={{
                display: 'flex', flexWrap: 'wrap', gap: '12px',
                marginTop: '0.9rem', padding: '0.85rem',
                background: 'rgba(0,0,0,0.025)',
                borderRadius: 10, border: '1.5px dashed rgba(0,0,0,0.1)',
              }}>
                {files.map((entry) => (
                  <FilePreview
                    key={entry.id}
                    entry={entry}
                    onRemove={() => removeFile(entry.id)}
                  />
                ))}
              </div>
            )}

            {errors.documents && <p style={{ color: '#e53e3e', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.documents}</p>}
            {errors.images    && <p style={{ color: '#e53e3e', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.images}</p>}
          </div>

          {errors.non_field_errors && (
            <p style={{ color: '#e53e3e', fontSize: '0.82rem', marginBottom: '0.75rem' }}>{errors.non_field_errors}</p>
          )}

          <button
            type="submit"
            className="btn btn--primary"
            disabled={sending || !canSend}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <IconSend />
            {sending ? t('teacher.messagesPage.btnSending') : t('teacher.messagesPage.btnSend')}
          </button>
        </form>
      </GlassCard>

      {/* ═══════ Liste des messages envoyés ═══════ */}
      <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>
        {t('teacher.messagesPage.sentMessages')}
        <span style={{ marginInlineStart: '0.5rem', fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>
          ({sent.length})
        </span>
      </h2>

      {loadingSent ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{t('teacher.messagesPage.loading')}</p>
      ) : sent.length === 0 ? (
        <GlassCard>
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '1.5rem 0', fontSize: '0.88rem' }}>
            {t('teacher.messagesPage.noMessagesSent')}
          </p>
        </GlassCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {sent.map((msg) => {
            const date = new Date(msg.created_at).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', year: 'numeric' });
            const isConfirming = confirmDeleteId === msg.id;
            return (
              <GlassCard key={msg.id} style={{ padding: '1rem 1.25rem' }}>
                {/* En-tête : titre + date + bouton supprimer */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.35rem' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: '0.92rem' }}>{msg.title}</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {msg._classNames && <span><span className="dir-flip">→</span> {msg._classNames}</span>}
                      {msg.subject_name && <span>· {msg.subject_name}</span>}
                      <span style={{ padding: '0.1rem 0.45rem', borderRadius: 999, background: 'rgba(18,183,106,0.1)', color: '#12b76a', fontWeight: 600 }}>
                        {t('teacher.messagesPage.recipientCount').replace('{count}', msg.recipient_count)}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{date}</span>
                    {!isConfirming && (
                      <button
                        type="button"
                        title={t('ui.teacherMsg.deleteMsg')}
                        onClick={() => setConfirmDeleteId(msg.id)}
                        style={{
                          width: 28, height: 28, borderRadius: '50%',
                          border: '1.5px solid rgba(229,62,62,0.35)',
                          background: 'rgba(229,62,62,0.06)',
                          color: '#e53e3e', fontSize: '0.85rem',
                          cursor: 'pointer', display: 'flex',
                          alignItems: 'center', justifyContent: 'center',
                          flexShrink: 0, transition: 'background 0.15s',
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(229,62,62,0.14)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(229,62,62,0.06)'}
                      >
                        🗑
                      </button>
                    )}
                  </div>
                </div>

                {/* Corps du message */}
                {msg.message && (
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: '0.5rem 0', lineHeight: 1.55 }}>
                    {msg.message}
                  </p>
                )}

                {/* Barre de lecture */}
                <ReadProgress
                  readCount={msg.read_count}
                  recipientCount={msg.recipient_count}
                  label={t('teacher.messagesPage.readProgress')}
                />

                {/* Pièces jointes */}
                {msg.attachments?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
                    {msg.attachments.map((a) => <AttachmentLink key={a.id ?? a.name} att={a} />)}
                  </div>
                )}

                {/* Confirmation de suppression inline */}
                {isConfirming && (
                  <div style={{
                    marginTop: '0.85rem',
                    padding: '0.75rem 1rem',
                    borderRadius: 8,
                    background: 'rgba(229,62,62,0.06)',
                    border: '1.5px solid rgba(229,62,62,0.25)',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    gap: '1rem', flexWrap: 'wrap',
                  }}>
                    <span style={{ fontSize: '0.86rem', color: '#c53030', fontWeight: 500 }}>
                      {t('teacher.messagesPage.deleteConfirm')}
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn--sm"
                        style={{ background: '#e53e3e', color: '#fff', border: 'none' }}
                        disabled={deleting}
                        onClick={() => handleDelete(msg.id)}
                      >
                        {deleting ? t('teacher.messagesPage.btnDeleting') : t('teacher.messagesPage.btnConfirmDelete')}
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        disabled={deleting}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        {t('teacher.messagesPage.btnCancelDelete')}
                      </button>
                    </div>
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}
      </>)}
    </div>
  );
}
