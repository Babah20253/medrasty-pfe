import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParent } from '../../context/ParentContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet, apiUpload, apiPost, apiDelete, BASE } from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import VoiceRecorder from '../../components/VoiceRecorder';
import { dateLocale } from '../../i18n/dateLocale';

/* ── Icônes pièces jointes ── */
const absUrl = (url) => (url && url.startsWith('/') ? `${BASE}${url}` : url);

function Attachment({ att }) {
  const url  = absUrl(att.url || att.file);
  const type = att.attachment_type || '';
  const name = att.original_name || att.filename || 'fichier';
  const isAudio = type === 'audio' || /\.(mp3|ogg|wav|m4a|aac|webm)$/i.test(name);
  const isImg   = type === 'image' || /\.(jpe?g|png|gif|webp|svg)$/i.test(name);

  if (isAudio) {
    return (
      <div style={{ background: 'rgba(0,0,0,0.06)', borderRadius: 8, padding: '0.5rem 0.75rem' }}>
        <audio controls src={url} style={{ width: '100%', minWidth: 220, height: 36, display: 'block' }} />
        <div style={{ fontSize: '0.7rem', opacity: 0.55, marginTop: '0.25rem' }}>{name}</div>
      </div>
    );
  }

  if (isImg) {
    return (
      <a href={url} target="_blank" rel="noreferrer">
        <img src={url} alt={name}
          style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8, objectFit: 'cover', display: 'block', cursor: 'pointer' }} />
      </a>
    );
  }

  return (
    <a href={url} target="_blank" rel="noreferrer" download={name}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.7rem', borderRadius: 6, fontSize: '0.78rem', textDecoration: 'none', color: 'var(--text-primary)', background: 'rgba(0,0,0,0.07)', border: '1px solid rgba(0,0,0,0.13)' }}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      <span style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
    </a>
  );
}

/* ── Fil de discussion ── */
function ThreadView({ ticket, onBack, onReplySent, isBlocked, t }) {
  const { addToast } = useToast();
  const [body, setBody]       = useState('');
  const [files, setFiles]     = useState([]);
  const [sending, setSending] = useState(false);
  const replyImgRef  = useRef(null);
  const replyPdfRef  = useRef(null);
  const messagesEnd  = useRef(null);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ticket.messages]);

  const addFiles = (fileArr, field) =>
    setFiles((p) => [...p, ...fileArr.map((f) => ({
      file: f, field, name: f.name,
      previewUrl: /\.(jpe?g|png|gif|webp|svg)$/i.test(f.name) ? URL.createObjectURL(f) : null,
    }))]);

  const removeFile = (i) => {
    setFiles((p) => {
      if (p[i]?.previewUrl) URL.revokeObjectURL(p[i].previewUrl);
      return p.filter((_, j) => j !== i);
    });
  };

  const addAudio = (file) =>
    setFiles((p) => [...p, { file, field: 'audios', name: file.name, previewUrl: null }]);

  const send = async (e) => {
    e.preventDefault();
    if (!body.trim() && files.length === 0) return;
    setSending(true);
    try {
      const fd = new FormData();
      fd.append('body', body.trim());
      files.forEach((f) => fd.append(f.field, f.file));
      const msg = await apiUpload(`/api/reclamations/parent/tickets/${ticket.id}/reply/`, fd, 'POST');
      onReplySent(msg);
      setBody('');
      setFiles([]);
    } catch (err) {
      addToast(err?.message || t('parent.claimsPage.sendError'), 'error');
    } finally {
      setSending(false);
    }
  };

  const isClosed = ticket.status === 'closed';

  /* skip the first message (ticket creation) — discussion only */
  const chatMessages = (ticket.messages || []).slice(1);

  const fmtTime = (dt) => {
    const d = new Date(dt);
    return d.toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
  };
  const fmtDay = (dt) => {
    const d = new Date(dt);
    return d.toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.08)', background: 'var(--surface,#fff)' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.7rem 1rem', background: 'var(--color-primary,#465fff)', flexShrink: 0 }}>
        <button type="button" onClick={onBack}
          style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 8, color: '#fff', cursor: 'pointer', padding: '0.3rem 0.6rem', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
          <span className="dir-flip">←</span>
        </button>
        <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ticket.subject}</div>
          <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.75)' }}>Secrétariat · #{ticket.reference}</div>
        </div>
      </div>

      {/* ── Messages ── */}
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', background: '#f0f2f5' }}>

        {chatMessages.length === 0 && (
          <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2rem 1rem' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '0.5rem', opacity: 0.4 }}>
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            <div>{t('ui.messages.noMessagesYet')}</div>
          </div>
        )}

        {chatMessages.map((msg, idx) => {
          const isParent = msg.sender_role === 'parent';
          const atts     = msg.attachments || [];
          const images   = atts.filter((a) => a.attachment_type === 'image' || /\.(jpe?g|png|gif|webp|svg)$/i.test(a.original_name || ''));
          const audios   = atts.filter((a) => a.attachment_type === 'audio' || /\.(mp3|ogg|wav|m4a|aac|webm)$/i.test(a.original_name || ''));
          const docs     = atts.filter((a) => !images.includes(a) && !audios.includes(a));

          /* show date separator when day changes */
          const showDay = idx === 0 || fmtDay(msg.created_at) !== fmtDay(chatMessages[idx - 1].created_at);

          return (
            <React.Fragment key={msg.id}>
              {showDay && (
                <div style={{ textAlign: 'center', margin: '0.5rem 0' }}>
                  <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.7rem', borderRadius: 999, background: 'rgba(0,0,0,0.1)', color: 'var(--text-muted)' }}>{fmtDay(msg.created_at)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: isParent ? 'flex-end' : 'flex-start' }}>
                <div style={{ maxWidth: 'min(78%, 520px)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  {/* Sender name — secretary only */}
                  {!isParent && (
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-primary,#465fff)', paddingInlineStart: '0.5rem' }}>{msg.sender_name}</span>
                  )}

                  {/* Bubble */}
                  <div style={{
                    background: isParent ? 'var(--color-primary,#465fff)' : '#fff',
                    borderRadius: isParent ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    padding: '0.5rem 0.7rem',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                    overflow: 'hidden',
                  }}>
                    {/* Images inside bubble */}
                    {images.length > 0 && (
                      <div style={{ display: 'grid', gridTemplateColumns: images.length === 1 ? '1fr' : 'repeat(2,1fr)', gap: '0.3rem', marginBottom: (msg.body || docs.length || audios.length) ? '0.5rem' : 0, borderRadius: 10, overflow: 'hidden' }}>
                        {images.map((a) => {
                          const url = absUrl(a.url || a.file);
                          return (
                            <a key={a.id} href={url} target="_blank" rel="noreferrer" style={{ display: 'block' }}>
                              <img src={url} alt={a.original_name || ''} style={{ width: '100%', height: images.length === 1 ? 200 : 110, objectFit: 'cover', display: 'block', borderRadius: 8 }} />
                            </a>
                          );
                        })}
                      </div>
                    )}

                    {/* Docs inside bubble */}
                    {docs.map((a) => {
                      const url  = absUrl(a.url || a.file);
                      const name = a.original_name || 'fichier';
                      return (
                        <a key={a.id} href={url} download={name} target="_blank" rel="noreferrer"
                          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.45rem 0.6rem', borderRadius: 8, background: isParent ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.05)', textDecoration: 'none', marginBottom: '0.3rem' }}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={isParent ? '#fff' : '#e53e3e'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                          <span style={{ fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, color: isParent ? '#fff' : 'var(--text-primary)' }}>{name}</span>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={isParent ? 'rgba(255,255,255,0.6)' : 'var(--text-muted)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        </a>
                      );
                    })}

                    {/* Audio inside bubble */}
                    {audios.map((a) => {
                      const url = absUrl(a.url || a.file);
                      return (
                        <div key={a.id} style={{ marginBottom: '0.3rem' }}>
                          <audio controls src={url} style={{ width: '100%', height: 32, display: 'block', borderRadius: 6 }} />
                        </div>
                      );
                    })}

                    {/* Text */}
                    {msg.body && (
                      <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.55, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', color: isParent ? '#fff' : 'var(--text-primary)' }}>
                        {msg.body}
                      </p>
                    )}

                    {/* Time */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.2rem' }}>
                      <span style={{ fontSize: '0.63rem', color: isParent ? 'rgba(255,255,255,0.6)' : 'var(--text-muted)' }}>{fmtTime(msg.created_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}

        <div ref={messagesEnd} />
      </div>

      {/* ── Input ── */}
      {isClosed ? (
        <div style={{ padding: '0.75rem 1rem', background: 'var(--surface,#fff)', textAlign: 'center', fontSize: '0.83rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(0,0,0,0.07)' }}>
          {t('parent.claimsPage.closedMsg')}
        </div>
      ) : isBlocked ? (
        <div style={{ padding: '0.75rem 1rem', background: 'rgba(229,62,62,0.04)', textAlign: 'center', fontSize: '0.83rem', color: '#e53e3e', borderTop: '1px solid rgba(229,62,62,0.15)' }}>
          {t('parent.claimsPage.blockedMsg')}
        </div>
      ) : (
        <form onSubmit={send} style={{ background: 'var(--surface,#fff)', borderTop: '1px solid rgba(0,0,0,0.07)', padding: '0.6rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {/* File previews */}
          {files.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', padding: '0.4rem 0' }}>
              {files.map((f, i) => f.field === 'audios' ? (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.5rem', background: 'rgba(70,95,255,0.08)', borderRadius: 20, fontSize: '0.75rem', color: 'var(--color-primary,#465fff)' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>
                  {f.name}
                  <button type="button" onClick={() => removeFile(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e53e3e', fontWeight: 700, fontSize: '0.9rem', lineHeight: 1, padding: 0 }}>×</button>
                </div>
              ) : f.previewUrl ? (
                <div key={i} style={{ position: 'relative', width: 56, height: 56, borderRadius: 8, overflow: 'hidden', flexShrink: 0, border: '1px solid rgba(0,0,0,0.1)' }}>
                  <img src={f.previewUrl} alt={f.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  <button type="button" onClick={() => removeFile(i)} style={{ position: 'absolute', top: 1, insetInlineEnd: 1, width: 16, height: 16, borderRadius: '50%', background: 'rgba(0,0,0,0.65)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '0.7rem', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>×</button>
                </div>
              ) : (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.5rem', background: 'rgba(229,62,62,0.07)', border: '1px solid rgba(229,62,62,0.2)', borderRadius: 20, fontSize: '0.74rem', maxWidth: 160 }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{f.name}</span>
                  <button type="button" onClick={() => removeFile(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e53e3e', fontWeight: 700, fontSize: '0.9rem', lineHeight: 1, flexShrink: 0, padding: 0 }}>×</button>
                </div>
              ))}
            </div>
          )}

          {/* Text + send row */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e); } }}
              placeholder={t('parent.claimsPage.replyPlaceholder')}
              rows={1}
              style={{ flex: 1, padding: '0.55rem 0.85rem', borderRadius: 22, border: '1px solid rgba(0,0,0,0.13)', background: '#f0f2f5', color: 'var(--text-primary)', fontSize: '0.88rem', resize: 'none', outline: 'none', lineHeight: 1.5, maxHeight: 120, overflowY: 'auto' }}
            />
            <button type="submit" disabled={sending || (!body.trim() && files.length === 0)}
              style={{ width: 42, height: 42, borderRadius: '50%', background: (sending || (!body.trim() && files.length === 0)) ? 'rgba(0,0,0,0.15)' : 'var(--color-primary,#465fff)', border: 'none', cursor: (sending || (!body.trim() && files.length === 0)) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'background 0.15s' }}>
              {sending ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><circle cx="12" cy="12" r="9" opacity=".3"/><path d="M12 3a9 9 0 0 1 9 9"/></svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              )}
            </button>
          </div>

          {/* Attach buttons */}
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            <input ref={replyImgRef} type="file" multiple accept="image/*" style={{ display: 'none' }} onChange={(e) => { addFiles(Array.from(e.target.files), 'images'); e.target.value = ''; }} />
            <input ref={replyPdfRef} type="file" multiple accept=".pdf" style={{ display: 'none' }} onChange={(e) => { addFiles(Array.from(e.target.files), 'pdfs'); e.target.value = ''; }} />
            <button type="button" onClick={() => replyImgRef.current?.click()}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.65rem', borderRadius: 20, border: '1px solid rgba(0,0,0,0.12)', background: 'transparent', cursor: 'pointer', fontSize: '0.78rem', color: 'var(--text-secondary,#555)' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              Image
            </button>
            <button type="button" onClick={() => replyPdfRef.current?.click()}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.65rem', borderRadius: 20, border: '1px solid rgba(0,0,0,0.12)', background: 'transparent', cursor: 'pointer', fontSize: '0.78rem', color: 'var(--text-secondary,#555)' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              PDF
            </button>
            <VoiceRecorder onRecorded={addAudio} />
          </div>
        </form>
      )}
    </div>
  );
}

/* ── Page principale ── */
export default function ParentClaimsPage() {
  const { myChildren } = useParent();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const TICKET_TYPES = [
    { value: 'note',       label: t('parent.claimsPage.typeNote') },
    { value: 'absence',    label: t('parent.claimsPage.typeAbsence') },
    { value: 'document',   label: t('parent.claimsPage.typeDocument') },
    { value: 'plainte',    label: t('parent.claimsPage.typePlainte') },
    { value: 'suggestion', label: t('parent.claimsPage.typeSuggestion') },
    { value: 'autre',      label: t('parent.claimsPage.typeAutre') },
  ];

  const STATUS_MAP = {
    unread:   { label: t('parent.claimsPage.statusUnread'),   cls: 'status-pill--overdue' },
    read:     { label: t('parent.claimsPage.statusRead'),     cls: 'status-pill--pending' },
    resolved: { label: t('parent.claimsPage.statusResolved'), cls: 'status-pill--paid' },
    closed:   { label: t('parent.claimsPage.statusClosed'),   cls: 'status-pill--inactive' },
  };

  function statusPill(status) {
    const s = STATUS_MAP[status] || { label: status, cls: 'status-pill--pending' };
    return <span className={`status-pill ${s.cls}`}>{s.label}</span>;
  }

  function typeLabel(type) {
    return TICKET_TYPES.find((tk) => tk.value === type)?.label || type;
  }

  const [tab, setTab]               = useState('list');
  const [tickets, setTickets]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [disabledMsg, setDisabledMsg] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage]             = useState(1);
  const [numPages, setNumPages]     = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 20;

  const [form, setForm]   = useState({ ticket_type: '', subject: '', message: '', student: '' });
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const newImgRef = useRef(null);
  const newPdfRef = useRef(null);

  const loadTickets = useCallback(async (p = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterType)   params.set('type', filterType);
      if (filterStatus) params.set('status', filterStatus);
      params.set('page', p);
      params.set('page_size', PAGE_SIZE);
      const data = await apiGet(`/api/reclamations/parent/tickets/?${params}`);
      setTickets(data?.results || []);
      setNumPages(data?.num_pages || 1);
      setTotalCount(data?.count || 0);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [filterType, filterStatus, page]);

  useEffect(() => { setPage(1); }, [filterType, filterStatus]);
  useEffect(() => { loadTickets(); }, [loadTickets]);

  const [viewMode, setViewMode] = useState('detail'); // 'detail' | 'thread'
  const [threadFromList, setThreadFromList] = useState(false);

  const openTicket = async (ticket) => {
    try {
      const detail = await apiGet(`/api/reclamations/parent/tickets/${ticket.id}/`);
      setSelected(detail);
      setViewMode('detail');
      setThreadFromList(false);
    } catch {
      addToast(t('parent.claimsPage.loadError'), 'error');
    }
  };

  const addFiles = (fileArr, field) =>
    setFiles((p) => [...p, ...fileArr.map((f) => ({
      file: f, field, name: f.name,
      previewUrl: /\.(jpe?g|png|gif|webp|svg)$/i.test(f.name) ? URL.createObjectURL(f) : null,
    }))]);

  const removeFile = (i) =>
    setFiles((p) => {
      if (p[i]?.previewUrl) URL.revokeObjectURL(p[i].previewUrl);
      return p.filter((_, j) => j !== i);
    });

  const addAudioMain = (file) =>
    setFiles((p) => [...p, { file, field: 'audios', name: file.name, previewUrl: null }]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.ticket_type || !form.subject || !form.message) {
      addToast(t('parent.claimsPage.validationError'), 'error');
      return;
    }
    setSending(true);
    setDisabledMsg('');
    try {
      const fd = new FormData();
      fd.append('ticket_type', form.ticket_type);
      fd.append('subject', form.subject.trim());
      fd.append('body', form.message.trim());
      if (form.student) fd.append('student_id', form.student);
      files.forEach((f) => fd.append(f.field, f.file));
      await apiUpload('/api/reclamations/parent/tickets/', fd, 'POST');
      addToast(t('parent.claimsPage.sendSuccess'));
      setForm({ ticket_type: '', subject: '', message: '', student: '' });
      setFiles([]);
      setTab('list');
      loadTickets();
    } catch (err) {
      if (err?.status === 403) {
        setDisabledMsg(err.data?.detail || err.message || t('ui.messages.accessDenied'));
      } else {
        addToast(err?.message || t('parent.claimsPage.sendError'), 'error');
      }
    } finally {
      setSending(false);
    }
  };

  const onReplySent = (msg) => {
    setSelected((prev) => ({
      ...prev,
      messages: [...(prev.messages || []), msg],
    }));
  };

  const [pendingDelete, setPendingDelete] = useState(null);

  const confirmDelete = async () => {
    const tk = pendingDelete;
    setPendingDelete(null);
    try {
      await apiDelete(`/api/reclamations/parent/tickets/${tk.id}/`);
      setTickets((prev) => prev.filter((t) => t.id !== tk.id));
      addToast(t('parent.claimsPage.deleteSuccess'));
    } catch (err) {
      addToast(err?.message || t('parent.claimsPage.deleteError'), 'error');
    }
  };

  /* ── Ticket sélectionné ── */
  if (selected) {
    /* Vue thread/discussion */
    if (viewMode === 'thread') {
      const handleThreadBack = () => {
        if (threadFromList) {
          setSelected(null);
          setThreadFromList(false);
        } else {
          setViewMode('detail');
        }
      };
      return (
        <div style={{ padding: '1rem', height: '100vh', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }}>
          <ThreadView
            ticket={selected}
            onBack={handleThreadBack}
            onReplySent={onReplySent}
            isBlocked={selected.is_parent_blocked}
            t={t}
          />
        </div>
      );
    }

    /* Vue détail */
    const firstMsg = selected.messages?.[0];
    const STATUS_MAP_LOCAL = {
      unread:   { label: t('parent.claimsPage.statusUnread'),   cls: 'status-pill--overdue' },
      read:     { label: t('parent.claimsPage.statusRead'),     cls: 'status-pill--pending' },
      resolved: { label: t('parent.claimsPage.statusResolved'), cls: 'status-pill--paid' },
      closed:   { label: t('parent.claimsPage.statusClosed'),   cls: 'status-pill--inactive' },
    };
    const sp = STATUS_MAP_LOCAL[selected.status] || { label: selected.status, cls: 'status-pill--pending' };
    const TICKET_TYPES_LOCAL = [
      { value: 'note',       label: t('parent.claimsPage.typeNote') },
      { value: 'absence',    label: t('parent.claimsPage.typeAbsence') },
      { value: 'document',   label: t('parent.claimsPage.typeDocument') },
      { value: 'plainte',    label: t('parent.claimsPage.typePlainte') },
      { value: 'suggestion', label: t('parent.claimsPage.typeSuggestion') },
      { value: 'autre',      label: t('parent.claimsPage.typeAutre') },
    ];
    const typeLabel2 = TICKET_TYPES_LOCAL.find((tk) => tk.value === selected.ticket_type)?.label || selected.ticket_type;

    return (
      <div className="page">
        <GlassCard style={{ maxWidth: 720 }}>
          <button type="button"
            onClick={() => { setSelected(null); setViewMode('detail'); }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginBottom: '1.25rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-primary,#465fff)', fontWeight: 600, fontSize: '0.88rem', padding: 0 }}>
            <span className="dir-flip">←</span> {t('parent.claimsPage.backBtn')}
          </button>

          {/* Titre + badges */}
          <h2 style={{ margin: '0 0 0.55rem', fontSize: '1.4rem', fontWeight: 800, lineHeight: 1.25 }}>
            {selected.subject}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <span className={`status-pill ${sp.cls}`}>{sp.label}</span>
            <span style={{ fontSize: '0.75rem', padding: '0.1rem 0.4rem', borderRadius: 999, background: 'rgba(70,95,255,0.1)', color: 'var(--color-primary,#465fff)', fontWeight: 600 }}>{typeLabel2}</span>
            <span style={{ fontSize: '0.73rem', fontFamily: 'monospace', color: 'var(--text-muted)' }}>#{selected.reference}</span>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid rgba(0,0,0,0.08)', margin: '0 0 1.1rem' }} />

          {/* Corps du premier message */}
          {firstMsg?.body && (
            <p style={{ margin: '0 0 1rem', fontSize: '0.93rem', lineHeight: 1.75, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', color: 'var(--text-primary)' }}>
              {firstMsg.body}
            </p>
          )}

          {/* Pièces jointes initiales */}
          {firstMsg?.attachments?.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
              {firstMsg.attachments.map((a) => {
                const url = a.url || a.file;
                const name = a.original_name || a.filename || 'fichier';
                const isImg = a.attachment_type === 'image' || /\.(jpe?g|png|gif|webp|svg)$/i.test(name);
                const isAudio = a.attachment_type === 'audio' || /\.(mp3|ogg|wav|m4a|aac|webm)$/i.test(name);
                if (isAudio) return (
                  <div key={a.id} style={{ padding: '0.5rem 0.75rem', borderRadius: 10, background: 'var(--card-bg,#f0f2f5)', border: '1px solid rgba(0,0,0,0.08)' }}>
                    <audio controls src={url} style={{ width: '100%', height: 32, display: 'block' }} />
                  </div>
                );
                if (isImg) return (
                  <a key={a.id} href={url} target="_blank" rel="noreferrer" style={{ display: 'block', borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.08)', maxWidth: 320 }}>
                    <img src={url} alt={name} style={{ width: '100%', objectFit: 'cover', display: 'block' }} />
                  </a>
                );
                return (
                  <a key={a.id} href={url} download={name} target="_blank" rel="noreferrer"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.75rem', borderRadius: 10, background: 'var(--card-bg,#f0f2f5)', border: '1px solid rgba(0,0,0,0.08)', textDecoration: 'none', color: 'var(--text-primary)' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    <span style={{ fontSize: '0.83rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{name}</span>
                  </a>
                );
              })}
            </div>
          )}

          {/* Bouton Discussion */}
          {!selected.is_parent_blocked && selected.status !== 'closed' && selected.chat_enabled && (
            <div style={{ paddingTop: '1rem', borderTop: '1px solid rgba(0,0,0,0.08)' }}>
              <button type="button"
                onClick={() => setViewMode('thread')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.2rem', borderRadius: 10, border: '1.5px solid rgba(70,95,255,0.3)', background: 'transparent', color: 'var(--color-primary,#465fff)', fontWeight: 600, fontSize: '0.88rem', cursor: 'pointer', transition: 'all 0.15s' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-primary,#465fff)'; e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-primary,#465fff)'; }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                Discussion ({(selected.messages?.length ?? 1) - 1} réponse{(selected.messages?.length ?? 1) - 1 !== 1 ? 's' : ''})
              </button>
            </div>
          )}
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('parent.claimsPage.title')}</h1>
          <p className="page-header__sub">{t('parent.claimsPage.subtitle')}</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => setTab(tab === 'new' ? 'list' : 'new')}>
          {tab === 'new' ? t('parent.claimsPage.myRequests') : t('parent.claimsPage.newRequest')}
        </button>
      </header>

      {/* ── Formulaire nouvelle demande ── */}
      {tab === 'new' && (
        <GlassCard style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.25rem' }}>{t('parent.claimsPage.newRequestTitle')}</h2>
          <form onSubmit={handleCreate}>

            {/* Type */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                {t('parent.claimsPage.typeLabel')} <span style={{ color: '#e53e3e' }}>*</span>
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {TICKET_TYPES.map((tk) => (
                  <button key={tk.value} type="button"
                    onClick={() => setForm((f) => ({ ...f, ticket_type: tk.value }))}
                    style={{
                      padding: '0.28rem 0.75rem', borderRadius: 999, fontSize: '0.81rem', cursor: 'pointer',
                      border: `2px solid ${form.ticket_type === tk.value ? 'var(--color-primary,#465fff)' : 'var(--border-color,rgba(0,0,0,0.15))'}`,
                      background: form.ticket_type === tk.value ? 'var(--color-primary,#465fff)' : 'transparent',
                      color: form.ticket_type === tk.value ? '#fff' : 'var(--text-primary)',
                      fontWeight: form.ticket_type === tk.value ? 600 : 400,
                    }}>
                    {tk.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Élève concerné (si plusieurs enfants) */}
            {myChildren.length > 1 && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                  {t('parent.claimsPage.studentLabel')} <span style={{ fontSize: '0.75rem', fontWeight: 400 }}>{t('parent.claimsPage.studentOptional')}</span>
                </label>
                <select className="search-input" value={form.student} onChange={(e) => setForm((f) => ({ ...f, student: e.target.value }))}>
                  <option value="">{t('parent.claimsPage.allChildren')}</option>
                  {myChildren.map((c) => (
                    <option key={c.id} value={c.id}>{c.first_name} {c.last_name} — {c.class_name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Sujet */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                {t('parent.claimsPage.subjectLabel')} <span style={{ color: '#e53e3e' }}>*</span>
              </label>
              <input
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder={t('parent.claimsPage.subjectPlaceholder')}
                style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid var(--border-color,rgba(0,0,0,0.15))', background: 'var(--surface,#fff)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
              />
            </div>

            {/* Message */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                {t('parent.claimsPage.messageLabel')} <span style={{ color: '#e53e3e' }}>*</span>
              </label>
              <textarea
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                placeholder={t('parent.claimsPage.messagePlaceholder')}
                rows={5}
                style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: 8, border: '1px solid var(--border-color,rgba(0,0,0,0.15))', background: 'var(--surface,#fff)', color: 'var(--text-primary)', fontSize: '0.88rem', resize: 'vertical', outline: 'none', boxSizing: 'border-box' }}
              />
            </div>

            {/* Pièces jointes */}
            <div style={{ marginBottom: '1.25rem' }}>
              <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                {t('parent.claimsPage.attachmentsLabel')} <span style={{ fontWeight: 400 }}>{t('parent.claimsPage.attachmentsOptional')}</span>
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input ref={newImgRef} type="file" multiple accept="image/*" style={{ display: 'none' }} onChange={(e) => { addFiles(Array.from(e.target.files), 'images'); e.target.value = ''; }} />
                <input ref={newPdfRef} type="file" multiple accept=".pdf" style={{ display: 'none' }} onChange={(e) => { addFiles(Array.from(e.target.files), 'pdfs'); e.target.value = ''; }} />
                <button type="button" className="btn btn--ghost btn--sm" style={{ cursor: 'pointer' }} onClick={() => newImgRef.current?.click()}>📷 {t('common.image')}</button>
                <button type="button" className="btn btn--ghost btn--sm" style={{ cursor: 'pointer' }} onClick={() => newPdfRef.current?.click()}>📄 PDF</button>
                <VoiceRecorder onRecorded={addAudioMain} />
              </div>
              {files.filter(f => f.field !== 'audios').length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem' }}>
                  {files.map((f, i) => f.field === 'audios' ? null : f.previewUrl ? (
                    <div key={i} style={{ position: 'relative', width: 90, height: 90, borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.12)', flexShrink: 0 }}>
                      <img src={f.previewUrl} alt={f.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      <button type="button" onClick={() => removeFile(i)} style={{ position: 'absolute', top: 3, insetInlineEnd: 3, width: 20, height: 20, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
                    </div>
                  ) : (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.7rem', background: 'rgba(229,62,62,0.07)', border: '1px solid rgba(229,62,62,0.2)', borderRadius: 8, fontSize: '0.76rem', maxWidth: 200 }}>
                      <span>📄</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{f.name}</span>
                      <button type="button" onClick={() => removeFile(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e53e3e', fontWeight: 700, fontSize: '1rem', lineHeight: 1, flexShrink: 0 }}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {disabledMsg && (
              <p style={{ padding: '0.75rem 1rem', marginBottom: '0.75rem', borderRadius: 8, background: 'rgba(229,62,62,0.06)', border: '1px solid rgba(229,62,62,0.2)', color: '#e53e3e', fontSize: '0.88rem' }}>
                {disabledMsg}
              </p>
            )}
            <button type="submit" className="btn btn--primary" disabled={sending}>
              {sending ? t('parent.claimsPage.sending') : t('parent.claimsPage.sendBtn')}
            </button>
          </form>
        </GlassCard>
      )}

      {/* ── Liste des demandes ── */}
      {tab === 'list' && (
        <>
          {/* Filtres */}
          <GlassCard style={{ padding: '0.75rem 1rem', marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select className="search-input" value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ minWidth: 180 }}>
              <option value="">{t('parent.claimsPage.allTypes')}</option>
              {TICKET_TYPES.map((tk) => <option key={tk.value} value={tk.value}>{tk.label}</option>)}
            </select>
            <select className="search-input" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ minWidth: 150 }}>
              <option value="">{t('parent.claimsPage.allStatuses')}</option>
              {Object.entries(STATUS_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            {(filterType || filterStatus) && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setFilterType(''); setFilterStatus(''); }}>
                {t('parent.claimsPage.resetFilters')}
              </button>
            )}
          </GlassCard>

          {loading ? (
            <p className="empty-msg">{t('parent.claimsPage.loading')}</p>
          ) : tickets.length === 0 ? (
            <GlassCard>
              <p style={{ textAlign: 'center', padding: '2.5rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {t('parent.claimsPage.noRequests')}{' '}
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setTab('new')}>
                  {t('parent.claimsPage.createFirst')}
                </button>
              </p>
            </GlassCard>
          ) : (
            <GlassCard style={{ padding: 0, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.87rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color,rgba(0,0,0,0.1))' }}>
                    {[
                      t('parent.claimsPage.colReference'),
                      t('parent.claimsPage.colSubject'),
                      t('parent.claimsPage.colType'),
                      t('parent.claimsPage.colDate'),
                      t('parent.claimsPage.colStatus'),
                      '',
                    ].map((h, idx) => (
                      <th key={idx} style={{ padding: '0.65rem 1rem', textAlign: 'start', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', background: 'rgba(70,95,255,0.05)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((tk) => (
                    <tr key={tk.id} style={{ borderBottom: '1px solid var(--border-color,rgba(0,0,0,0.06))' }}>
                      <td style={{ padding: '0.7rem 1rem', fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--text-muted)' }}>#{tk.reference}</td>
                      <td style={{ padding: '0.7rem 1rem', fontWeight: 500, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tk.subject}</td>
                      <td style={{ padding: '0.7rem 1rem' }}>
                        <span style={{ fontSize: '0.75rem', padding: '0.1rem 0.4rem', borderRadius: 999, background: 'rgba(70,95,255,0.08)', color: 'var(--color-primary,#465fff)', fontWeight: 600 }}>
                          {typeLabel(tk.ticket_type)}
                        </span>
                      </td>
                      <td style={{ padding: '0.7rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {new Date(tk.created_at).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td style={{ padding: '0.7rem 1rem' }}>{statusPill(tk.status)}</td>
                      <td style={{ padding: '0.7rem 1rem' }}>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          <button type="button" className="btn btn--sm btn--primary" onClick={() => openTicket(tk)}>
                            {t('parent.claimsPage.viewBtn')}
                          </button>
                          {tk.chat_enabled && tk.status !== 'closed' ? (
                            <button type="button" className="btn btn--sm btn--ghost"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--color-primary,#465fff)', borderColor: 'rgba(70,95,255,0.3)' }}
                              onClick={async () => {
                                try {
                                  const detail = await apiGet(`/api/reclamations/parent/tickets/${tk.id}/`);
                                  setSelected(detail);
                                  setViewMode('thread');
                                  setThreadFromList(true);
                                } catch {
                                  addToast(t('parent.claimsPage.loadError'), 'error');
                                }
                              }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                              </svg>
                              Discussion
                            </button>
                          ) : tk.status !== 'closed' ? (
                            <button type="button" className="btn btn--sm btn--ghost" disabled
                              title={t('ui.messages.discussionDisabled')}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-muted)', borderColor: 'rgba(0,0,0,0.1)', cursor: 'not-allowed', opacity: 0.5 }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                              </svg>
                              Discussion
                            </button>
                          ) : null}
                          {tk.status === 'unread' && (
                            <button type="button" className="btn btn--sm btn--ghost"
                              style={{ color: '#e53e3e', borderColor: 'rgba(229,62,62,0.3)' }}
                              onClick={() => setPendingDelete(tk)}>
                              {t('parent.claimsPage.deleteBtn')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {numPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 1rem', borderTop: '1px solid var(--border-color,rgba(0,0,0,0.08))', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <span>
                    {totalCount} {totalCount > 1 ? t('parent.claimsPage.countPlural') : t('parent.claimsPage.countSingle')} — {t('parent.claimsPage.pageLabel')} {page} / {numPages}
                  </span>
                  <div style={{ display: 'flex', gap: '0.3rem' }}>
                    <button type="button" className="btn btn--ghost btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t('parent.claimsPage.prevBtn')}</button>
                    {Array.from({ length: numPages }, (_, i) => i + 1).filter((p) => p === 1 || p === numPages || Math.abs(p - page) <= 1).reduce((acc, p, idx, arr) => {
                      if (idx > 0 && p - arr[idx - 1] > 1) acc.push('…');
                      acc.push(p);
                      return acc;
                    }, []).map((item, idx) =>
                      item === '…'
                        ? <span key={`ellipsis-${idx}`} style={{ padding: '0 0.3rem' }}>…</span>
                        : <button key={item} type="button" className={`btn btn--sm ${item === page ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setPage(item)}>{item}</button>
                    )}
                    <button type="button" className="btn btn--ghost btn--sm" disabled={page >= numPages} onClick={() => setPage((p) => p + 1)}>{t('parent.claimsPage.nextBtn')}</button>
                  </div>
                </div>
              )}
            </GlassCard>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title={t('parent.claimsPage.deleteBtn')}
        message={t('parent.claimsPage.deleteConfirm')}
        confirmLabel={t('parent.claimsPage.deleteBtn')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
