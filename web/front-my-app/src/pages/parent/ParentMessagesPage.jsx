import React, { useEffect, useMemo, useState } from 'react';
import GlassCard from '../../components/GlassCard';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet } from '../../utils/api';
import { dateLocale } from '../../i18n/dateLocale';

/* ── Temps relatif ── */
function relativeTime(dateStr, now, t) {
  if (!dateStr) return '—';
  const diff = Math.max(0, now - new Date(dateStr).getTime());
  const s = Math.floor(diff / 1000);
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  const d = Math.floor(diff / 86_400_000);
  const w = Math.floor(diff / 604_800_000);
  if (s < 10)  return t('parent.messagesPage.instantly');
  if (s < 60)  return s > 1 ? t('parent.messagesPage.secondsAgoP').replace('{n}', s) : t('parent.messagesPage.secondsAgo').replace('{n}', s);
  if (m < 60)  return m > 1 ? t('parent.messagesPage.minutesAgoP').replace('{n}', m) : t('parent.messagesPage.minutesAgo').replace('{n}', m);
  if (h < 24)  return h > 1 ? t('parent.messagesPage.hoursAgoP').replace('{n}', h) : t('parent.messagesPage.hoursAgo').replace('{n}', h);
  if (d < 7)   return d > 1 ? t('parent.messagesPage.daysAgoP').replace('{n}', d) : t('parent.messagesPage.daysAgo').replace('{n}', d);
  return w > 1 ? t('parent.messagesPage.weeksAgoP').replace('{n}', w) : t('parent.messagesPage.weeksAgo').replace('{n}', w);
}

function fmtFull(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/* ── Icônes pièces jointes ── */
const IconPdf = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="8" y1="13" x2="16" y2="13"/>
  </svg>
);
const IconImg = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3182ce" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <circle cx="8.5" cy="8.5" r="1.5"/>
    <polyline points="21 15 16 10 5 21"/>
  </svg>
);
const IconDownload = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

function AttachmentLink({ att }) {
  const name  = att.filename || att.original_name || att.name || 'fichier';
  const isPdf = name.toLowerCase().endsWith('.pdf') || att.attachment_type === 'pdf';
  return (
    <a
      href={att.file || att.url} download={name} target="_blank" rel="noreferrer"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
        padding: '0.3rem 0.65rem',
        background: isPdf ? 'rgba(229,62,62,0.08)' : 'rgba(49,130,206,0.08)',
        border: `1px solid ${isPdf ? 'rgba(229,62,62,0.25)' : 'rgba(49,130,206,0.25)'}`,
        borderRadius: '6px', fontSize: '0.76rem', textDecoration: 'none', color: 'var(--text-primary)',
      }}
    >
      {isPdf ? <IconPdf /> : <IconImg />}
      <span style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
      <IconDownload />
    </a>
  );
}

/* ── Plage de dates approximative pour un semestre ── */
function getPeriodRange(periodName, academicYearName) {
  const parts = (academicYearName || '').split('/');
  const y1 = parseInt(parts[0]) || new Date().getFullYear() - 1;
  const y2 = parseInt(parts[1]) || new Date().getFullYear();
  const isFirst = /1|s1|premier/i.test(periodName || '');
  if (isFirst) {
    return { from: new Date(`${y1}-09-01`), to: new Date(`${y2}-01-31T23:59:59`) };
  }
  return { from: new Date(`${y2}-02-01`), to: new Date(`${y2}-08-31T23:59:59`) };
}

/* ── Chip de filtre ── */
function FilterChip({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: '0.35rem 0.9rem',
        borderRadius: '999px',
        border: `1.5px solid ${active ? 'var(--color-primary, #465fff)' : 'var(--border-color, rgba(0,0,0,0.15))'}`,
        background: active ? 'var(--color-primary, #465fff)' : 'transparent',
        color: active ? '#fff' : 'var(--text-secondary)',
        fontWeight: active ? 600 : 400,
        fontSize: '0.83rem',
        cursor: 'pointer',
        transition: 'all 0.15s',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </button>
  );
}

const isImageFile = (name) => /\.(png|jpe?g|gif|webp|svg)$/i.test(name || '');

function SenderAvatar({ photo, name, color = '#465fff', size = 42 }) {
  const initials = (name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  if (photo) return <img src={photo} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />;
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.36, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
      {initials}
    </div>
  );
}

function MsgAttachments({ attachments }) {
  if (!attachments?.length) return null;
  const images = attachments.filter((a) => isImageFile(a.filename || a.name));
  const files  = attachments.filter((a) => !isImageFile(a.filename || a.name));
  return (
    <div style={{ marginTop: '0.85rem' }}>
      {images.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.5rem', marginBottom: files.length ? '0.65rem' : 0 }}>
          {images.map((att, i) => (
            <div key={att.id ?? i} style={{ position: 'relative', borderRadius: '0.5rem', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.1)' }}>
              <a href={att.file || att.url} target="_blank" rel="noreferrer">
                <img src={att.file || att.url} alt={att.filename || att.name} style={{ width: '100%', height: 110, objectFit: 'cover', display: 'block' }} />
              </a>
              <a href={att.file || att.url} download={att.filename || att.name}
                style={{ position: 'absolute', bottom: 5, insetInlineEnd: 5, display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.25rem 0.5rem', borderRadius: '0.35rem', background: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: '0.7rem', fontWeight: 600, textDecoration: 'none' }}>
                <IconDownload /> Télécharger
              </a>
            </div>
          ))}
        </div>
      )}
      {files.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          {files.map((att, i) => <AttachmentLink key={att.id ?? i} att={att} />)}
        </div>
      )}
    </div>
  );
}

export default function ParentMessagesPage() {
  const { addToast } = useToast();
  const { t } = useLanguage();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 10_000); return () => clearInterval(id); }, []);

  const [messages, setMessages]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [msgTab, setMsgTab]       = useState('teacher');   // 'teacher' | 'secretary'
  const [selectedMsg, setSelectedMsg] = useState(null);

  useEffect(() => {
    apiGet('/api/messaging/inbox/')
      .then((data) => {
        const all = data?.results || (Array.isArray(data) ? data : []);
        setMessages(all);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const teacherMsgs    = useMemo(() => messages.filter((m) => m.sender_role === 'teacher'),    [messages]);
  const secretaryMsgs  = useMemo(() => messages.filter((m) => m.sender_role === 'secretary'),  [messages]);
  const unreadTeacher  = useMemo(() => teacherMsgs.filter((m) => !m.is_read).length,   [teacherMsgs]);
  const unreadSecretary = useMemo(() => secretaryMsgs.filter((m) => !m.is_read).length, [secretaryMsgs]);
  const unreadTotal    = unreadTeacher + unreadSecretary;

  const openMsg = async (msg) => {
    if (!msg.is_read) {
      try {
        await apiGet(`/api/messaging/inbox/${msg.id}/`);
        setMessages((prev) => prev.map((m) => m.id === msg.id ? { ...m, is_read: true } : m));
      } catch (_) {}
    }
    setSelectedMsg(msg);
  };

  if (loading) return <div className="page"><p style={{ color: 'var(--text-muted)', padding: '2rem' }}>{t('common.loadingShort')}</p></div>;

  const currentList = msgTab === 'teacher' ? teacherMsgs : secretaryMsgs;
  const accentColor = msgTab === 'teacher' ? '#465fff' : '#059669';

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>
            {t('ui.messages.title')}
            {unreadTotal > 0 && (
              <span style={{ marginInlineStart: '0.6rem', padding: '0.15rem 0.55rem', borderRadius: 999, background: '#e53e3e', color: '#fff', fontSize: '0.75rem', fontWeight: 700, verticalAlign: 'middle' }}>
                {unreadTotal}
              </span>
            )}
          </h1>
          <p className="page-header__sub">{t('ui.messages.subtitle')}</p>
        </div>
      </header>

      {/* Onglets */}
      <div style={{ display: 'flex', gap: '0', marginBottom: '1.25rem', borderBottom: '2px solid rgba(0,0,0,0.08)' }}>
        {[
          { key: 'teacher',   label: t('ui.messages.fromTeachers'), unread: unreadTeacher,   color: '#465fff' },
          { key: 'secretary', label: t('ui.messages.fromDirection'),   unread: unreadSecretary, color: '#059669' },
        ].map(({ key, label, unread, color }) => (
          <button key={key} type="button"
            onClick={() => { setMsgTab(key); setSelectedMsg(null); }}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.65rem 1.25rem', background: 'none', border: 'none', cursor: 'pointer',
              fontSize: '0.9rem', fontWeight: msgTab === key ? 700 : 400,
              color: msgTab === key ? color : 'var(--text-muted)',
              borderBottom: msgTab === key ? `2.5px solid ${color}` : '2.5px solid transparent',
              marginBottom: '-2px', transition: 'all 0.15s',
            }}
          >
            {label}
            {unread > 0 && (
              <span style={{ padding: '0.1rem 0.45rem', borderRadius: 99, background: color, color: '#fff', fontSize: '0.7rem', fontWeight: 700 }}>
                {unread}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Vue détail */}
      {selectedMsg ? (
        <GlassCard style={{ maxWidth: 700 }}>
          <button type="button" onClick={() => setSelectedMsg(null)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginBottom: '1.2rem', background: 'none', border: 'none', cursor: 'pointer', color: accentColor, fontWeight: 600, fontSize: '0.88rem', padding: 0 }}>
            <span className="dir-flip">←</span> Retour
          </button>

          {/* Expéditeur */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <SenderAvatar photo={selectedMsg.sender_photo} name={selectedMsg.sender_name} color={accentColor} size={46} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem' }}>{selectedMsg.sender_name || '—'}</p>
              {selectedMsg.sender_role && (
                <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{selectedMsg.sender_role}</p>
              )}
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{fmtFull(selectedMsg.created_at)}</span>
          </div>

          {/* Sujet */}
          <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.4rem', fontWeight: 800, lineHeight: 1.2 }}>
            {selectedMsg.subject || t('ui.messages.noSubject')}
          </h2>

          {/* Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {selectedMsg.message_type === 'urgent' && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.15rem 0.5rem', borderRadius: 99, background: '#fee2e2', color: '#dc2626', fontSize: '0.74rem', fontWeight: 700 }}>{t('ui.messages.urgent')}</span>
            )}
            {selectedMsg.subject_name && (
              <span style={{ fontSize: '0.74rem', padding: '0.15rem 0.5rem', borderRadius: 99, background: `${accentColor}18`, color: accentColor, fontWeight: 600 }}>{selectedMsg.subject_name}</span>
            )}
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid rgba(0,0,0,0.08)', margin: '0 0 1rem' }} />

          {/* Corps */}
          {selectedMsg.body && (
            <p style={{ margin: '0 0 0.5rem', fontSize: '0.93rem', lineHeight: 1.75, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word' }}>{selectedMsg.body}</p>
          )}

          {/* Pièces jointes */}
          <MsgAttachments attachments={selectedMsg.attachments} />
        </GlassCard>
      ) : (
        /* Liste */
        currentList.length === 0 ? (
          <GlassCard>
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2.5rem 0', fontSize: '0.9rem' }}>
              {msgTab === 'teacher' ? t('ui.messages.noTeacherMsg') : t('ui.messages.noDirectionMsg')}
            </p>
          </GlassCard>
        ) : (
          <GlassCard style={{ padding: 0 }}>
            {currentList.map((msg, idx) => {
              const urgent  = msg.message_type === 'urgent';
              return (
                <div key={msg.id} onClick={() => openMsg(msg)}
                  style={{ display: 'flex', gap: '0.85rem', padding: '0.9rem 1.1rem', cursor: 'pointer', borderBottom: idx < currentList.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none', borderInlineStart: `3px solid ${urgent ? '#dc2626' : (msg.is_read ? 'transparent' : accentColor)}`, transition: 'background 0.12s' }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.025)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <SenderAvatar photo={msg.sender_photo} name={msg.sender_name} color={accentColor} size={42} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.15rem' }}>
                      {!msg.is_read && <span style={{ width: 7, height: 7, borderRadius: '50%', background: accentColor, flexShrink: 0 }} />}
                      <span style={{ fontWeight: msg.is_read ? 500 : 700, fontSize: '0.88rem' }}>{msg.sender_name || '—'}</span>
                      {msg.subject_name && <span style={{ fontSize: '0.7rem', padding: '0.05rem 0.35rem', borderRadius: 99, background: `${accentColor}18`, color: accentColor, fontWeight: 600 }}>{msg.subject_name}</span>}
                      {urgent && <span style={{ fontSize: '0.68rem', padding: '0.05rem 0.35rem', borderRadius: 99, background: '#fee2e2', color: '#dc2626', fontWeight: 700 }}>{t('ui.messages.urgent')}</span>}
                    </div>
                    <p style={{ margin: '0 0 0.2rem', fontWeight: msg.is_read ? 400 : 600, fontSize: '0.85rem' }}>{msg.subject || t('ui.messages.noSubject')}</p>
                    {msg.body && (
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                        {msg.body}
                      </p>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.3rem', flexShrink: 0 }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{relativeTime(msg.created_at, now, t)}</span>
                    {msg.attachments?.length > 0 && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>📎 {msg.attachments.length}</span>}
                  </div>
                </div>
              );
            })}
          </GlassCard>
        )
      )}
    </div>
  );
}
