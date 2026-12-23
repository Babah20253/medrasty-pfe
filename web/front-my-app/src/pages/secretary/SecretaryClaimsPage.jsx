import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSecretary } from '../../context/SecretaryContext';
import { apiGet, apiPost, apiUpload, apiDelete, BASE } from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import VoiceRecorder from '../../components/VoiceRecorder';
import { dateLocale } from '../../i18n/dateLocale';

const absUrl = (url) => (url && url.startsWith('/') ? `${BASE}${url}` : url);

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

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

/* ── Vue discussion secrétaire (style WhatsApp) ── */
function SecretaryThreadView({ ticket, onBack, onUpdate }) {
  const { addToast } = useToast();
  const { t } = useLanguage();
  const [body, setBody]         = useState('');
  const [files, setFiles]       = useState([]);
  const [sending, setSending]   = useState(false);
  const [toggling, setToggling] = useState(false);
  const imgRef      = useRef(null);
  const pdfRef      = useRef(null);
  const messagesEnd = useRef(null);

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
      const msg = await apiUpload(`/api/reclamations/secretary/tickets/${ticket.id}/reply/`, fd, 'POST');
      onUpdate({ ...ticket, messages: [...(ticket.messages || []), msg] });
      setBody('');
      setFiles([]);
    } catch (err) {
      addToast(err?.message || t('ui.secMsg.errSend'), 'error');
    } finally {
      setSending(false);
    }
  };

  const toggleDiscussion = async () => {
    setToggling(true);
    const endpoint = ticket.chat_enabled ? 'disable-chat' : 'enable-chat';
    try {
      await apiPost(`/api/reclamations/secretary/tickets/${ticket.id}/${endpoint}/`, {});
      onUpdate({ ...ticket, chat_enabled: !ticket.chat_enabled });
      addToast(ticket.chat_enabled ? t('ui.claims.chatDisabled') : t('ui.claims.chatEnabled'));
    } catch (err) {
      addToast(err?.message || t('ui.claims.error'), 'error');
    } finally {
      setToggling(false);
    }
  };

  const chatMessages = (ticket.messages || []).slice(1);
  const enabled = ticket.chat_enabled;

  const fmtTime = (dt) => new Date(dt).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
  const fmtDay  = (dt) => new Date(dt).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.08)', background: 'var(--surface,#fff)' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.7rem 1rem', background: 'var(--color-primary,#465fff)', flexShrink: 0, flexWrap: 'wrap' }}>
        <button type="button" onClick={onBack}
          style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 8, color: '#fff', cursor: 'pointer', padding: '0.3rem 0.6rem', fontSize: '0.82rem', fontWeight: 600, flexShrink: 0 }}>
          <span className="dir-flip">←</span>
        </button>
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ticket.subject}</div>
          <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.7)' }}>{ticket.parent_name} · #{ticket.reference}</div>
        </div>
        {/* Toggle Activer/Désactiver */}
        <button type="button" onClick={toggleDiscussion} disabled={toggling}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.35rem 0.85rem', borderRadius: 20, border: '1.5px solid rgba(255,255,255,0.6)', background: enabled ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)', color: '#fff', fontWeight: 600, fontSize: '0.78rem', cursor: toggling ? 'not-allowed' : 'pointer', flexShrink: 0, transition: 'all 0.15s' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: enabled ? '#4ade80' : 'rgba(255,255,255,0.4)', display: 'inline-block', flexShrink: 0 }} />
          {toggling ? '…' : enabled ? 'Discussion ON' : 'Discussion OFF'}
        </button>
      </div>

      {/* Bandeau statut discussion */}
      {!enabled && (
        <div style={{ padding: '0.45rem 1rem', background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid rgba(245,158,11,0.2)', fontSize: '0.78rem', color: '#b45309', textAlign: 'center' }}>
          {t('ui.claims.chatOffBanner')}
        </div>
      )}

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', background: '#f0f2f5' }}>
        {chatMessages.length === 0 && (
          <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2rem 1rem', opacity: 0.6 }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '0.5rem', opacity: 0.5 }}>
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            <div>{t('ui.messages.noMessagesYet')}</div>
          </div>
        )}
        {chatMessages.map((msg, idx) => {
          const isParent = msg.sender_role === 'parent';
          const atts   = msg.attachments || [];
          const images = atts.filter((a) => a.attachment_type === 'image' || /\.(jpe?g|png|gif|webp|svg)$/i.test(a.original_name || ''));
          const audios = atts.filter((a) => a.attachment_type === 'audio' || /\.(mp3|ogg|wav|m4a|aac|webm)$/i.test(a.original_name || ''));
          const docs   = atts.filter((a) => !images.includes(a) && !audios.includes(a));
          const showDay = idx === 0 || fmtDay(msg.created_at) !== fmtDay(chatMessages[idx - 1].created_at);

          return (
            <React.Fragment key={msg.id}>
              {showDay && (
                <div style={{ textAlign: 'center', margin: '0.4rem 0' }}>
                  <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.7rem', borderRadius: 999, background: 'rgba(0,0,0,0.1)', color: 'var(--text-muted)' }}>{fmtDay(msg.created_at)}</span>
                </div>
              )}
              {/* Secretary = right (blue), Parent = left (white) */}
              <div style={{ display: 'flex', justifyContent: isParent ? 'flex-start' : 'flex-end' }}>
                <div style={{ maxWidth: 'min(78%, 520px)', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  {isParent && (
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-primary,#465fff)', paddingInlineStart: '0.5rem' }}>{msg.sender_name}</span>
                  )}
                  <div style={{ background: isParent ? '#fff' : 'var(--color-primary,#465fff)', borderRadius: isParent ? '16px 16px 16px 4px' : '16px 16px 4px 16px', padding: '0.5rem 0.7rem', boxShadow: '0 1px 2px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                    {images.length > 0 && (
                      <div style={{ display: 'grid', gridTemplateColumns: images.length === 1 ? '1fr' : 'repeat(2,1fr)', gap: '0.3rem', marginBottom: (msg.body || docs.length || audios.length) ? '0.5rem' : 0, borderRadius: 10, overflow: 'hidden' }}>
                        {images.map((a) => {
                          const url = absUrl(a.url || a.file);
                          return (
                            <a key={a.id} href={url} target="_blank" rel="noreferrer">
                              <img src={url} alt={a.original_name || ''} style={{ width: '100%', height: images.length === 1 ? 200 : 110, objectFit: 'cover', display: 'block', borderRadius: 8 }} />
                            </a>
                          );
                        })}
                      </div>
                    )}
                    {docs.map((a) => {
                      const url  = absUrl(a.url || a.file);
                      const name = a.original_name || 'fichier';
                      return (
                        <a key={a.id} href={url} download={name} target="_blank" rel="noreferrer"
                          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.45rem 0.6rem', borderRadius: 8, background: isParent ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.15)', textDecoration: 'none', marginBottom: '0.3rem' }}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={isParent ? '#e53e3e' : '#fff'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                          <span style={{ fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, color: isParent ? 'var(--text-primary)' : '#fff' }}>{name}</span>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={isParent ? 'var(--text-muted)' : 'rgba(255,255,255,0.6)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        </a>
                      );
                    })}
                    {audios.map((a) => (
                      <div key={a.id} style={{ marginBottom: '0.3rem' }}>
                        <audio controls src={absUrl(a.url || a.file)} style={{ width: '100%', height: 32, display: 'block', borderRadius: 6 }} />
                      </div>
                    ))}
                    {msg.body && (
                      <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.55, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', color: isParent ? 'var(--text-primary)' : '#fff' }}>
                        {msg.body}
                      </p>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.2rem' }}>
                      <span style={{ fontSize: '0.63rem', color: isParent ? 'var(--text-muted)' : 'rgba(255,255,255,0.6)' }}>{fmtTime(msg.created_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
        <div ref={messagesEnd} />
      </div>

      {/* Input */}
      <form onSubmit={send} style={{ background: 'var(--surface,#fff)', borderTop: '1px solid rgba(0,0,0,0.07)', padding: '0.6rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', flexShrink: 0 }}>
        {files.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', padding: '0.3rem 0' }}>
            {files.map((f, i) => f.field === 'audios' ? (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.5rem', background: 'rgba(70,95,255,0.08)', borderRadius: 20, fontSize: '0.75rem', color: 'var(--color-primary,#465fff)' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>
                {f.name}
                <button type="button" onClick={() => removeFile(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e53e3e', fontWeight: 700, padding: 0 }}>×</button>
              </div>
            ) : f.previewUrl ? (
              <div key={i} style={{ position: 'relative', width: 56, height: 56, borderRadius: 8, overflow: 'hidden', flexShrink: 0, border: '1px solid rgba(0,0,0,0.1)' }}>
                <img src={f.previewUrl} alt={f.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                <button type="button" onClick={() => removeFile(i)} style={{ position: 'absolute', top: 1, insetInlineEnd: 1, width: 16, height: 16, borderRadius: '50%', background: 'rgba(0,0,0,0.65)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '0.7rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
              </div>
            ) : (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.5rem', background: 'rgba(229,62,62,0.07)', border: '1px solid rgba(229,62,62,0.2)', borderRadius: 20, fontSize: '0.74rem', maxWidth: 160 }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{f.name}</span>
                <button type="button" onClick={() => removeFile(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e53e3e', fontWeight: 700, padding: 0 }}>×</button>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
          <textarea value={body} onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e); } }}
            placeholder={t('ui.claims.writePlaceholder')}
            rows={1}
            style={{ flex: 1, padding: '0.55rem 0.85rem', borderRadius: 22, border: '1px solid rgba(0,0,0,0.13)', background: '#f0f2f5', color: 'var(--text-primary)', fontSize: '0.88rem', resize: 'none', outline: 'none', lineHeight: 1.5, maxHeight: 120, overflowY: 'auto' }}
          />
          <button type="submit" disabled={sending || (!body.trim() && files.length === 0)}
            style={{ width: 42, height: 42, borderRadius: '50%', background: (sending || (!body.trim() && files.length === 0)) ? 'rgba(0,0,0,0.15)' : 'var(--color-primary,#465fff)', border: 'none', cursor: (sending || (!body.trim() && files.length === 0)) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <input ref={imgRef} type="file" multiple accept="image/*" style={{ display: 'none' }} onChange={(e) => { addFiles(Array.from(e.target.files), 'images'); e.target.value = ''; }} />
          <input ref={pdfRef} type="file" multiple accept=".pdf" style={{ display: 'none' }} onChange={(e) => { addFiles(Array.from(e.target.files), 'pdfs'); e.target.value = ''; }} />
          <button type="button" onClick={() => imgRef.current?.click()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.65rem', borderRadius: 20, border: '1px solid rgba(0,0,0,0.12)', background: 'transparent', cursor: 'pointer', fontSize: '0.78rem', color: 'var(--text-secondary,#555)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            Image
          </button>
          <button type="button" onClick={() => pdfRef.current?.click()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.65rem', borderRadius: 20, border: '1px solid rgba(0,0,0,0.12)', background: 'transparent', cursor: 'pointer', fontSize: '0.78rem', color: 'var(--text-secondary,#555)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            PDF
          </button>
          <VoiceRecorder onRecorded={addAudio} />
        </div>
      </form>
    </div>
  );
}

/* ── Carte stat ── */
function StatCard({ label, value, color }) {
  return (
    <div className="dash-metric glass-card" style={{ borderTop: `3px solid ${color}` }}>
      <div className="dash-metric__body">
        <span className="dash-metric__label">{label}</span>
        <h4 className="dash-metric__value" style={{ color }}>{value ?? 0}</h4>
      </div>
    </div>
  );
}

/* ── Avatar expéditeur ── */
function SenderAvatar({ name, size = 44 }) {
  const initials = (name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: 'rgba(70,95,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.35, fontWeight: 700, color: '#465fff', flexShrink: 0 }}>
      {initials}
    </div>
  );
}

/* ── Grille pièces jointes (style messages) ── */
function ClaimAttachmentGrid({ attachments }) {
  const { t } = useLanguage();
  if (!attachments?.length) return null;
  const isImg   = (a) => a.attachment_type === 'image'  || /\.(jpe?g|png|gif|webp|svg)$/i.test(a.original_name || '');
  const isAudio = (a) => a.attachment_type === 'audio'  || /\.(mp3|ogg|wav|m4a|aac|webm)$/i.test(a.original_name || '');
  const images  = attachments.filter(isImg);
  const audios  = attachments.filter(isAudio);
  const files   = attachments.filter((a) => !isImg(a) && !isAudio(a));
  return (
    <div style={{ marginTop: '1rem' }}>
      {images.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: (files.length || audios.length) ? '0.75rem' : 0 }}>
          {images.map((a) => {
            const url = absUrl(a.url || a.file);
            return (
              <div key={a.id} style={{ position: 'relative', width: 80, height: 80, borderRadius: '0.5rem', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.1)', background: '#f0f0f4', flexShrink: 0 }}>
                <a href={url} target="_blank" rel="noreferrer" style={{ display: 'block', width: '100%', height: '100%' }}>
                  <img src={url} alt={a.original_name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </a>
                <a href={url} download={a.original_name}
                  style={{ position: 'absolute', bottom: 3, insetInlineEnd: 3, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 20, height: 20, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', color: '#fff', textDecoration: 'none' }}>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                </a>
              </div>
            );
          })}
        </div>
      )}
      {audios.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: files.length ? '0.85rem' : 0 }}>
          {audios.map((a) => {
            const url = absUrl(a.url || a.file);
            return (
              <div key={a.id} style={{ background: 'rgba(70,95,255,0.04)', border: '1px solid rgba(70,95,255,0.12)', borderRadius: 8, padding: '0.5rem 0.75rem' }}>
                <audio controls src={url} style={{ width: '100%', height: 32, display: 'block' }} />
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{a.original_name}</div>
              </div>
            );
          })}
        </div>
      )}
      {files.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {files.map((a) => {
            const url  = absUrl(a.url || a.file);
            const name = a.original_name || 'fichier';
            return (
              <a key={a.id} href={url} download={name} target="_blank" rel="noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', borderRadius: '0.5rem', border: '1px solid rgba(229,62,62,0.25)', background: 'rgba(229,62,62,0.05)', fontSize: '0.83rem', fontWeight: 600, textDecoration: 'none', color: '#e53e3e' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                <span style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.72rem', background: '#e53e3e', color: '#fff', borderRadius: 99, padding: '0.15rem 0.5rem' }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  {t('common.downloadFile')}
                </span>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Détail ticket secrétaire ── */
function TicketDetail({ ticket, onBack, onUpdate, onDelete, t }) {
  const { addToast } = useToast();
  const [body, setBody]         = useState('');
  const [files, setFiles]       = useState([]);
  const [sending, setSending]   = useState(false);
  const [busy, setBusy]         = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const secImgRef = useRef(null);
  const secPdfRef = useRef(null);
  const secAudRef = useRef(null);

  const doDelete = async () => {
    setShowDeleteConfirm(false);
    setDeleting(true);
    try {
      await apiDelete(`/api/reclamations/secretary/tickets/${ticket.id}/`);
      addToast(t('secretary.claimsPage.deleteSuccess'));
      onDelete(ticket);
    } catch (err) {
      addToast(err?.message || t('secretary.claimsPage.deleteError'), 'error');
    } finally { setDeleting(false); }
  };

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

  const reply = async (e) => {
    e.preventDefault();
    if (!body.trim() && files.length === 0) return;
    setSending(true);
    try {
      const fd = new FormData();
      fd.append('body', body.trim());
      files.forEach((f) => fd.append(f.field, f.file));
      const msg = await apiUpload(`/api/reclamations/secretary/tickets/${ticket.id}/reply/`, fd, 'POST');
      onUpdate({ ...ticket, messages: [...(ticket.messages || []), msg] });
      setBody(''); setFiles([]);
    } catch (err) {
      addToast(err?.message || t('secretary.claimsPage.replyError'), 'error');
    } finally { setSending(false); }
  };

  const action = async (endpoint, successMsg, patch) => {
    setBusy(true);
    try {
      await apiPost(`/api/reclamations/secretary/tickets/${ticket.id}/${endpoint}/`, {});
      addToast(successMsg);
      onUpdate({ ...ticket, ...patch });
    } catch (err) {
      addToast(err?.message || t('common.error'), 'error');
    } finally { setBusy(false); }
  };

  const isClosed   = ticket.status === 'closed';
  const firstMsg   = ticket.messages?.[0];
  const allAtts    = firstMsg?.attachments || [];

  return (
    <div>
      {/* ── Bouton retour + Supprimer ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button type="button" onClick={onBack}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: 'none', border: 'none', cursor: 'pointer', color: '#465fff', fontWeight: 600, fontSize: '0.88rem', padding: 0 }}>
          <span className="dir-flip">←</span> {t('secretary.claimsPage.detailBack')}
        </button>
        <button type="button" disabled={deleting} onClick={() => setShowDeleteConfirm(true)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.75rem', borderRadius: 8, border: '1px solid rgba(229,62,62,0.35)', background: 'rgba(229,62,62,0.05)', color: '#e53e3e', fontWeight: 600, fontSize: '0.82rem', cursor: deleting ? 'not-allowed' : 'pointer' }}>
          {deleting ? '…' : t('secretary.claimsPage.deleteBtn')}
        </button>

        {/* Actions statut — poussées à droite */}
        {!isClosed && (
          <div style={{ marginInlineStart: 'auto', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {ticket.status !== 'resolved' && (
              <button type="button" className="btn btn--sm" style={{ background: '#12b76a', color: '#fff', border: 'none' }}
                disabled={busy} onClick={() => action('resolve', t('secretary.claimsPage.resolvedToast'), { status: 'resolved' })}>
                ✓ {t('secretary.claimsPage.detailResolve')}
              </button>
            )}
            <button type="button" className="btn btn--sm btn--ghost" style={{ color: '#e53e3e' }}
              disabled={busy} onClick={() => action('close', t('secretary.claimsPage.closedToast'), { status: 'closed' })}>
              {t('secretary.claimsPage.detailClose')}
            </button>
            {ticket.is_parent_blocked ? (
              <button type="button" className="btn btn--sm btn--ghost"
                disabled={busy} onClick={() => action('unblock-parent', t('secretary.claimsPage.unblockedToast'), { is_parent_blocked: false })}>
                {t('secretary.claimsPage.detailUnblockParent')}
              </button>
            ) : (
              <button type="button" className="btn btn--sm btn--ghost" style={{ color: '#e53e3e' }}
                disabled={busy} onClick={() => action('block-parent', t('secretary.claimsPage.blockedToast'), { is_parent_blocked: true })}>
                {t('secretary.claimsPage.detailBlockParent')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Avatar + nom parent + date (style SecretaryMessagesPage) ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.1rem' }}>
        <SenderAvatar name={ticket.parent_name} size={46} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: '0.97rem' }}>{ticket.parent_name}</p>
          <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {t('ui.claims.parent')}{ticket.parent_phone ? ` · ${ticket.parent_phone}` : ''}
            {ticket.student_name ? t('ui.claims.studentInfo', { name: ticket.student_name }) : ''}
          </p>
        </div>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{fmtDate(ticket.created_at)}</span>
      </div>

      {/* ── Titre (h2 grand, style messages) ── */}
      <h2 style={{ margin: '0 0 0.55rem', fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.25 }}>
        {ticket.subject}
      </h2>

      {/* ── Badges statut + type + référence ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {ticket._statusPill}
        <span style={{ fontSize: '0.76rem', padding: '0.18rem 0.55rem', borderRadius: 99, background: 'rgba(70,95,255,0.1)', color: '#465fff', fontWeight: 700 }}>
          {ticket._typeLabel}
        </span>
        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>#{ticket.reference}</span>
        {ticket.is_parent_blocked && (
          <span className="status-pill status-pill--overdue">{t('secretary.claimsPage.detailParentBlocked')}</span>
        )}
        {ticket.assigned_to_name && (
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Assigné à {ticket.assigned_to_name}</span>
        )}
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid rgba(0,0,0,0.08)', margin: '0 0 1.25rem' }} />

      {/* ── Corps du premier message ── */}
      {firstMsg?.body && (
        <p style={{ margin: '0 0 1.25rem', fontSize: '0.93rem', lineHeight: 1.75, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', color: 'var(--text-primary)' }}>
          {firstMsg.body}
        </p>
      )}

      {/* ── Pièces jointes du premier message ── */}
      <ClaimAttachmentGrid attachments={allAtts} />

      {/* ── Réponses (messages[1+]) ── */}
      {(ticket.messages || []).length > 1 && (
        <div style={{ marginTop: '1.5rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <hr style={{ flex: 1, border: 'none', borderTop: '1px solid rgba(0,0,0,0.08)' }} />
            {t('ui.claims.exchanges')}
            <hr style={{ flex: 1, border: 'none', borderTop: '1px solid rgba(0,0,0,0.08)' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {(ticket.messages || []).slice(1).map((msg) => {
              const isParent = msg.sender_role === 'parent';
              const atts   = msg.attachments || [];
              const images = atts.filter((a) => a.attachment_type === 'image' || /\.(jpe?g|png|gif|webp|svg)$/i.test(a.original_name || ''));
              const audios = atts.filter((a) => a.attachment_type === 'audio' || /\.(mp3|ogg|wav|m4a|aac|webm)$/i.test(a.original_name || ''));
              const docs   = atts.filter((a) => !images.includes(a) && !audios.includes(a));
              return (
                <div key={msg.id} style={{ display: 'flex', gap: '0.65rem', alignItems: 'flex-start' }}>
                  <SenderAvatar name={msg.sender_name} size={34} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{msg.sender_name}</span>
                      <span style={{ fontSize: '0.72rem', padding: '0.1rem 0.45rem', borderRadius: 99, background: isParent ? 'rgba(70,95,255,0.08)' : 'rgba(5,150,105,0.08)', color: isParent ? '#465fff' : '#059669', fontWeight: 600 }}>
                        {isParent ? t('ui.claims.parent') : t('ui.secMsg.secretary')}
                      </span>
                      <span style={{ marginInlineStart: 'auto', fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{fmtDate(msg.created_at)}</span>
                    </div>
                    {msg.body && (
                      <p style={{ margin: '0 0 0.5rem', fontSize: '0.88rem', lineHeight: 1.65, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', color: 'var(--text-primary)' }}>
                        {msg.body}
                      </p>
                    )}
                    <ClaimAttachmentGrid attachments={atts} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Formulaire réponse ── */}
      {!isClosed && (
        <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(0,0,0,0.08)' }}>
          <form onSubmit={reply}>
            <textarea value={body} onChange={(e) => setBody(e.target.value)}
              placeholder={t('secretary.claimsPage.detailReplyPlaceholder')} rows={3}
              style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: 10, border: '1px solid rgba(0,0,0,0.12)', background: 'var(--surface,#fff)', color: 'var(--text-primary)', fontSize: '0.88rem', resize: 'vertical', outline: 'none', boxSizing: 'border-box', marginBottom: '0.75rem' }}
            />
            {files.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem' }}>
                {files.map((f, i) => f.previewUrl ? (
                  <div key={i} style={{ position: 'relative', width: 72, height: 72, borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.1)', flexShrink: 0 }}>
                    <img src={f.previewUrl} alt={f.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    <button type="button" onClick={() => removeFile(i)} style={{ position: 'absolute', top: 2, insetInlineEnd: 2, width: 17, height: 17, borderRadius: '50%', background: 'rgba(0,0,0,0.65)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '0.7rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
                  </div>
                ) : (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.55rem', background: 'rgba(70,95,255,0.07)', border: '1px solid rgba(70,95,255,0.18)', borderRadius: 20, fontSize: '0.75rem', maxWidth: 180 }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{f.name}</span>
                    <button type="button" onClick={() => removeFile(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e53e3e', fontWeight: 700, padding: 0 }}>×</button>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input ref={secImgRef} type="file" multiple accept="image/*" style={{ display: 'none' }} onChange={(e) => { addFiles(Array.from(e.target.files), 'images'); e.target.value = ''; }} />
                <input ref={secPdfRef} type="file" multiple accept=".pdf" style={{ display: 'none' }} onChange={(e) => { addFiles(Array.from(e.target.files), 'pdfs'); e.target.value = ''; }} />
                <button type="button" onClick={() => secImgRef.current?.click()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.65rem', borderRadius: 20, border: '1px solid rgba(0,0,0,0.12)', background: 'transparent', cursor: 'pointer', fontSize: '0.78rem', color: 'var(--text-secondary,#555)' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                  Image
                </button>
                <button type="button" onClick={() => secPdfRef.current?.click()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.65rem', borderRadius: 20, border: '1px solid rgba(0,0,0,0.12)', background: 'transparent', cursor: 'pointer', fontSize: '0.78rem', color: 'var(--text-secondary,#555)' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  PDF
                </button>
                <VoiceRecorder onRecorded={addAudio} />
              </div>
              <button type="submit" className="btn btn--primary btn--sm" disabled={sending || (!body.trim() && files.length === 0)}>
                {sending ? t('secretary.claimsPage.detailSending') : t('secretary.claimsPage.detailReplyBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        title={t('secretary.claimsPage.deleteBtn')}
        message={t('secretary.claimsPage.deleteConfirm')}
        confirmLabel={t('secretary.claimsPage.deleteBtn')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        onConfirm={doDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}

/* ── Page principale ── */
export default function SecretaryClaimsPage() {
  const { school, formOptions } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const isUniversity = school?.type === 'university';

  /* Ticket types and status map built from t() so they update on language change */
  const TICKET_TYPES = [
    { value: 'note',       label: t('secretary.claimsPage.typeNote') },
    { value: 'absence',    label: t('secretary.claimsPage.typeAbsence') },
    { value: 'document',   label: t('secretary.claimsPage.typeDocument') },
    { value: 'plainte',    label: t('secretary.claimsPage.typePlainte') },
    { value: 'suggestion', label: t('secretary.claimsPage.typeSuggestion') },
    { value: 'autre',      label: t('secretary.claimsPage.typeAutre') },
  ];

  const SCHOOL_CYCLES = [
    { value: 'primary',     label: t('secretary.claimsPage.cyclePrimary') },
    { value: 'college',     label: t('secretary.claimsPage.cycleCollege') },
    { value: 'high_school', label: t('secretary.claimsPage.cycleLycee') },
  ];

  const STATUS_MAP = {
    unread:   { label: t('secretary.claimsPage.statusUnread'),   cls: 'status-pill--overdue' },
    read:     { label: t('secretary.claimsPage.statusRead'),     cls: 'status-pill--pending' },
    resolved: { label: t('secretary.claimsPage.statusResolved'), cls: 'status-pill--paid' },
    closed:   { label: t('secretary.claimsPage.statusClosed'),   cls: 'status-pill--inactive' },
  };

  const statusPill = (status) => {
    const s = STATUS_MAP[status] || { label: status, cls: 'status-pill--pending' };
    return <span className={`status-pill ${s.cls}`}>{s.label}</span>;
  };

  const typeLabel = (type) => TICKET_TYPES.find((tk) => tk.value === type)?.label || type;

  const [tickets,    setTickets]    = useState([]);
  const [stats,      setStats]      = useState({ unread: 0, in_progress: 0, resolved: 0, closed: 0 });
  const [loading,    setLoading]    = useState(true);
  const [selected,   setSelected]   = useState(null);
  const [settings,   setSettings]   = useState({ is_enabled: true });
  const [page,       setPage]       = useState(1);
  const [numPages,   setNumPages]   = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 20;

  // Filtres
  const [fType,     setFType]     = useState('');
  const [fStatus,   setFStatus]   = useState('');
  const [fDateFrom, setFDateFrom] = useState('');
  const [fDateTo,   setFDateTo]   = useState('');
  // École
  const [fCycle,    setFCycle]    = useState('');
  const [fLevelId,  setFLevelId]  = useState('');
  const [fClassId,  setFClassId]  = useState('');
  // Université
  const [fDeptId,   setFDeptId]   = useState('');
  const [fSpecId,   setFSpecId]   = useState('');
  const [fCycleId,  setFCycleId]  = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (fType)     p.set('type', fType);
      if (fStatus)   p.set('status', fStatus);
      if (fDateFrom) p.set('date_from', fDateFrom);
      if (fDateTo)   p.set('date_to', fDateTo);
      if (fCycle)    p.set('school_cycle', fCycle);
      if (fLevelId)  p.set('level_id', fLevelId);
      if (fClassId)  p.set('class_id', fClassId);
      if (fDeptId)   p.set('department_id', fDeptId);
      if (fSpecId)   p.set('specialty_id', fSpecId);
      if (fCycleId)  p.set('cycle_id', fCycleId);
      p.set('page', page);
      p.set('page_size', PAGE_SIZE);
      const data = await apiGet(`/api/reclamations/secretary/tickets/?${p}`);
      setTickets(data?.results || []);
      setNumPages(data?.num_pages || 1);
      setTotalCount(data?.count || 0);
      if (data?.stats) setStats(data.stats);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [fType, fStatus, fDateFrom, fDateTo, fCycle, fLevelId, fClassId, fDeptId, fSpecId, fCycleId, page]);

  useEffect(() => { setPage(1); }, [fType, fStatus, fDateFrom, fDateTo, fCycle, fLevelId, fClassId, fDeptId, fSpecId, fCycleId]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    apiGet('/api/reclamations/settings/').then(setSettings).catch(() => {});
  }, []);

  const openTicket = async (ticket) => {
    try {
      const detail = await apiGet(`/api/reclamations/secretary/tickets/${ticket.id}/`);
      // attach computed labels so TicketDetail can display them without re-calling t()
      detail._typeLabel  = typeLabel(detail.ticket_type);
      detail._statusPill = statusPill(detail.status);
      setSelected(detail);
      setTickets((prev) => prev.map((tk) => tk.id === ticket.id && tk.status === 'unread' ? { ...tk, status: 'read' } : tk));
    } catch {
      addToast(t('secretary.claimsPage.loadError'), 'error');
    }
  };

  const toggleSettings = async () => {
    try {
      const data = await apiPost('/api/reclamations/settings/', { is_enabled: !settings.is_enabled });
      setSettings(data);
      addToast(data.is_enabled ? t('secretary.claimsPage.enabledToast') : t('secretary.claimsPage.disabledToast'));
    } catch (err) {
      addToast(err?.message || t('common.error'), 'error');
    }
  };

  const [discussionTicket, setDiscussionTicket] = useState(null);

  const openDiscussion = async (ticket) => {
    try {
      const detail = await apiGet(`/api/reclamations/secretary/tickets/${ticket.id}/`);
      detail._typeLabel  = typeLabel(detail.ticket_type);
      detail._statusPill = statusPill(detail.status);
      setDiscussionTicket(detail);
    } catch {
      addToast(t('secretary.claimsPage.loadError'), 'error');
    }
  };

  const STATUS_TO_STAT = { unread: 'unread', read: 'in_progress', resolved: 'resolved', closed: 'closed' };

  const [pendingDelete, setPendingDelete] = useState(null);

  const deleteFromList = (tk) => setPendingDelete(tk);

  const confirmDeleteFromList = async () => {
    const tk = pendingDelete;
    setPendingDelete(null);
    try {
      await apiDelete(`/api/reclamations/secretary/tickets/${tk.id}/`);
      setTickets((prev) => prev.filter((t) => t.id !== tk.id));
      const key = STATUS_TO_STAT[tk.status];
      if (key) setStats((prev) => ({ ...prev, [key]: Math.max(0, (prev[key] ?? 0) - 1) }));
      addToast(t('secretary.claimsPage.deleteSuccess'));
    } catch (err) {
      addToast(err?.message || t('secretary.claimsPage.deleteError'), 'error');
    }
  };

  const onDetailDelete = (ticket) => {
    setTickets((prev) => prev.filter((t) => t.id !== ticket.id));
    const key = STATUS_TO_STAT[ticket.status];
    if (key) setStats((prev) => ({ ...prev, [key]: Math.max(0, (prev[key] ?? 0) - 1) }));
    setSelected(null);
  };

  const resetFilters = () => {
    setFType(''); setFStatus(''); setFDateFrom(''); setFDateTo('');
    setFCycle(''); setFLevelId(''); setFClassId('');
    setFDeptId(''); setFSpecId(''); setFCycleId('');
  };
  const hasFilters = fType || fStatus || fDateFrom || fDateTo || fCycle || fLevelId || fClassId || fDeptId || fSpecId || fCycleId;

  /* ── Vue discussion secrétaire ── */
  if (discussionTicket) {
    return (
      <div style={{ padding: '1rem', height: '100vh', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }}>
        <SecretaryThreadView
          ticket={discussionTicket}
          onBack={() => setDiscussionTicket(null)}
          onUpdate={setDiscussionTicket}
        />
      </div>
    );
  }

  /* ── Vue détail ── */
  if (selected) {
    return (
      <div className="page">
        <GlassCard>
          <TicketDetail
            ticket={selected}
            onBack={() => setSelected(null)}
            onUpdate={setSelected}
            onDelete={onDetailDelete}
            t={t}
          />
        </GlassCard>
      </div>
    );
  }

  const tableHeaders = [
    t('secretary.claimsPage.colRef'),
    t('secretary.claimsPage.colParent'),
    t('secretary.claimsPage.colPhone'),
    t('secretary.claimsPage.colStudent'),
    t('secretary.claimsPage.colType'),
    t('secretary.claimsPage.colSubject'),
    t('secretary.claimsPage.colDate'),
    t('secretary.claimsPage.colStatus'),
    t('secretary.claimsPage.colActions'),
  ];

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.claimsPage.title')}</h1>
          <p className="page-header__sub">{t('secretary.claimsPage.subtitle')}</p>
        </div>
        {/* Toggle système */}
        <button type="button" className={`btn ${settings.is_enabled ? 'btn--ghost' : 'btn--primary'}`} onClick={toggleSettings}>
          {settings.is_enabled ? t('secretary.claimsPage.disableSystem') : t('secretary.claimsPage.enableSystem')}
        </button>
      </header>

      {/* ── Cartes stats ── */}
      <div className="dash-metrics" style={{ marginBottom: '1.5rem' }}>
        <StatCard label={t('secretary.claimsPage.statUnread')}     value={stats.unread}      color="#e53e3e" />
        <StatCard label={t('secretary.claimsPage.statInProgress')} value={stats.in_progress} color="#f79009" />
        <StatCard label={t('secretary.claimsPage.statResolved')}   value={stats.resolved}    color="#12b76a" />
        <StatCard label={t('secretary.claimsPage.statClosed')}     value={stats.closed}      color="#94a3b8" />
      </div>

      {/* ── Filtres ── */}
      <GlassCard style={{ padding: '0.85rem 1rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'flex-end' }}>
          {/* Type + statut */}
          <select className="search-input" value={fType} onChange={(e) => setFType(e.target.value)} style={{ minWidth: 180 }}>
            <option value="">{t('secretary.claimsPage.allTypes')}</option>
            {TICKET_TYPES.map((tk) => <option key={tk.value} value={tk.value}>{tk.label}</option>)}
          </select>
          <select className="search-input" value={fStatus} onChange={(e) => setFStatus(e.target.value)} style={{ minWidth: 140 }}>
            <option value="">{t('secretary.claimsPage.allStatuses')}</option>
            {Object.entries(STATUS_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>

          {/* Dates */}
          <input type="date" className="search-input" value={fDateFrom} onChange={(e) => setFDateFrom(e.target.value)} title={t('ui.claims.dateFrom')} style={{ minWidth: 140 }} />
          <input type="date" className="search-input" value={fDateTo}   onChange={(e) => setFDateTo(e.target.value)}   title={t('ui.claims.dateTo')}   style={{ minWidth: 140 }} />

          {/* Filtres école */}
          {!isUniversity && (
            <>
              <select className="search-input" value={fCycle} onChange={(e) => { setFCycle(e.target.value); setFLevelId(''); setFClassId(''); }} style={{ minWidth: 130 }}>
                <option value="">{t('secretary.claimsPage.allCycles')}</option>
                {SCHOOL_CYCLES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <select className="search-input" value={fLevelId} onChange={(e) => { setFLevelId(e.target.value); setFClassId(''); }} style={{ minWidth: 140 }}>
                <option value="">{t('secretary.claimsPage.allLevels')}</option>
                {(formOptions?.levels || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
              <select className="search-input" value={fClassId} onChange={(e) => setFClassId(e.target.value)} style={{ minWidth: 140 }}>
                <option value="">{t('secretary.claimsPage.allClasses')}</option>
                {(formOptions?.classes || formOptions?.sections || []).filter((c) => !fLevelId || String(c.level_id) === fLevelId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </>
          )}

          {/* Filtres université */}
          {isUniversity && (
            <>
              <select className="search-input" value={fDeptId} onChange={(e) => { setFDeptId(e.target.value); setFSpecId(''); }} style={{ minWidth: 150 }}>
                <option value="">{t('secretary.claimsPage.allDepts')}</option>
                {(formOptions?.departments || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select className="search-input" value={fSpecId} onChange={(e) => setFSpecId(e.target.value)} style={{ minWidth: 150 }}>
                <option value="">{t('secretary.claimsPage.allSpecs')}</option>
                {(formOptions?.specialties || []).filter((s) => !fDeptId || String(s.department_id) === fDeptId).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select className="search-input" value={fCycleId} onChange={(e) => setFCycleId(e.target.value)} style={{ minWidth: 130 }}>
                <option value="">{t('secretary.claimsPage.allCycles')}</option>
                {(formOptions?.cycles || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </>
          )}

          <button type="button" className="btn btn--primary btn--sm" onClick={load}>{t('secretary.claimsPage.filterBtn')}</button>
          {hasFilters && <button type="button" className="btn btn--ghost btn--sm" onClick={resetFilters}>{t('secretary.claimsPage.resetBtn')}</button>}
        </div>
      </GlassCard>

      {/* ── Tableau ── */}
      {loading ? (
        <p className="empty-msg">{t('secretary.claimsPage.loading')}</p>
      ) : tickets.length === 0 ? (
        <GlassCard>
          <p style={{ textAlign: 'center', padding: '2.5rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {t('secretary.claimsPage.noData')}
          </p>
        </GlassCard>
      ) : (
        <GlassCard style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.87rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color,rgba(0,0,0,0.1))' }}>
                  {tableHeaders.map((h) => (
                    <th key={h} style={{ padding: '0.65rem 0.85rem', textAlign: 'start', fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em', background: 'rgba(70,95,255,0.05)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tickets.map((tk) => (
                  <tr key={tk.id}
                    style={{
                      borderBottom: '1px solid var(--border-color,rgba(0,0,0,0.06))',
                      background: tk.status === 'unread' ? 'rgba(229,62,62,0.03)' : undefined,
                      fontWeight: tk.status === 'unread' ? 600 : 400,
                    }}>
                    <td style={{ padding: '0.65rem 0.85rem', fontFamily: 'monospace', fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>#{tk.reference}</td>
                    <td style={{ padding: '0.65rem 0.85rem', whiteSpace: 'nowrap' }}>{tk.parent_name}</td>
                    <td style={{ padding: '0.65rem 0.85rem', color: 'var(--text-muted)', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>{tk.parent_phone}</td>
                    <td style={{ padding: '0.65rem 0.85rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{tk.student_name || '—'}</td>
                    <td style={{ padding: '0.65rem 0.85rem', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: '0.73rem', padding: '0.1rem 0.4rem', borderRadius: 999, background: 'rgba(70,95,255,0.08)', color: 'var(--color-primary,#465fff)', fontWeight: 600 }}>
                        {typeLabel(tk.ticket_type)}
                      </span>
                    </td>
                    <td style={{ padding: '0.65rem 0.85rem', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tk.subject}</td>
                    <td style={{ padding: '0.65rem 0.85rem', color: 'var(--text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                      {new Date(tk.created_at).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td style={{ padding: '0.65rem 0.85rem' }}>{statusPill(tk.status)}</td>
                    <td style={{ padding: '0.65rem 0.85rem' }}>
                      <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn--sm btn--primary" onClick={() => openTicket(tk)}>
                          {t('secretary.claimsPage.viewBtn')}
                        </button>
                        <button type="button" className="btn btn--sm btn--ghost"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--color-primary,#465fff)', borderColor: 'rgba(70,95,255,0.3)' }}
                          onClick={() => openDiscussion(tk)}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                          Discussion
                          {tk.chat_enabled && (
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', flexShrink: 0 }} />
                          )}
                        </button>
                        <button type="button" className="btn btn--sm btn--ghost"
                          style={{ color: '#e53e3e', borderColor: 'rgba(229,62,62,0.3)' }}
                          onClick={() => deleteFromList(tk)}>
                          {t('secretary.claimsPage.deleteBtn')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {numPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 1rem', borderTop: '1px solid var(--border-color,rgba(0,0,0,0.08))', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <span>{totalCount} {totalCount > 1 ? t('secretary.claimsPage.paginationInfoPlural') : t('secretary.claimsPage.paginationInfo')} — page {page} / {numPages}</span>
              <div style={{ display: 'flex', gap: '0.3rem' }}>
                <button type="button" className="btn btn--ghost btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t('secretary.claimsPage.prevBtn')}</button>
                {Array.from({ length: numPages }, (_, i) => i + 1).filter((p) => p === 1 || p === numPages || Math.abs(p - page) <= 1).reduce((acc, p, idx, arr) => {
                  if (idx > 0 && p - arr[idx - 1] > 1) acc.push('…');
                  acc.push(p);
                  return acc;
                }, []).map((item, idx) =>
                  item === '…'
                    ? <span key={`ellipsis-${idx}`} style={{ padding: '0 0.3rem' }}>…</span>
                    : <button key={item} type="button" className={`btn btn--sm ${item === page ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setPage(item)}>{item}</button>
                )}
                <button type="button" className="btn btn--ghost btn--sm" disabled={page >= numPages} onClick={() => setPage((p) => p + 1)}>{t('secretary.claimsPage.nextBtn')}</button>
              </div>
            </div>
          )}
        </GlassCard>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title={t('secretary.claimsPage.deleteBtn')}
        message={t('secretary.claimsPage.deleteConfirm')}
        confirmLabel={t('secretary.claimsPage.deleteBtn')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        onConfirm={confirmDeleteFromList}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
