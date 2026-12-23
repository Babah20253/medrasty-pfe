import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import { dateLocale } from '../../i18n/dateLocale';

function relativeTime(dateStr, now, keys, t) {
  if (!dateStr) return '—';
  const diff = Math.max(0, now - new Date(dateStr).getTime());
  const s = Math.floor(diff / 1000);
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  const d = Math.floor(diff / 86_400_000);
  const w = Math.floor(diff / 604_800_000);
  if (s < 10) return t(`parent.${keys}.instantly`);
  if (s < 60)  return s > 1 ? t(`parent.${keys}.secondsAgoP`).replace('{n}', s) : t(`parent.${keys}.secondsAgo`).replace('{n}', s);
  if (m < 60)  return m > 1 ? t(`parent.${keys}.minutesAgoP`).replace('{n}', m) : t(`parent.${keys}.minutesAgo`).replace('{n}', m);
  if (h < 24)  return h > 1 ? t(`parent.${keys}.hoursAgoP`).replace('{n}', h) : t(`parent.${keys}.hoursAgo`).replace('{n}', h);
  if (d < 7)   return d > 1 ? t(`parent.${keys}.daysAgoP`).replace('{n}', d) : t(`parent.${keys}.daysAgo`).replace('{n}', d);
  return w > 1 ? t(`parent.${keys}.weeksAgoP`).replace('{n}', w) : t(`parent.${keys}.weeksAgo`).replace('{n}', w);
}

function fmtFull(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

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

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg)$/i;

function AttachmentGrid({ attachments }) {
  if (!attachments?.length) return null;
  const images = attachments.filter((a) => IMAGE_EXT.test(a.filename || a.name || ''));
  const files  = attachments.filter((a) => !IMAGE_EXT.test(a.filename || a.name || ''));
  return (
    <div style={{ marginTop: '0.85rem' }}>
      {images.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '0.6rem', marginBottom: files.length ? '0.75rem' : 0 }}>
          {images.map((att) => {
            const name = att.filename || att.name || 'image';
            const url  = att.file || att.url;
            return (
              <div key={att.id} style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.1)', aspectRatio: '4/3', background: '#f5f5f5' }}>
                <img src={url} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                <a href={url} download={name} target="_blank" rel="noreferrer"
                  style={{ position: 'absolute', bottom: 0, insetInlineStart: 0, insetInlineEnd: 0, background: 'rgba(0,0,0,0.55)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', padding: '0.4rem 0', fontSize: '0.75rem', fontWeight: 600, textDecoration: 'none' }}>
                  <IconDownload /> Télécharger
                </a>
              </div>
            );
          })}
        </div>
      )}
      {files.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          {files.map((att) => {
            const name   = att.filename || att.name || 'fichier';
            const url    = att.file || att.url;
            const isPdf  = name.toLowerCase().endsWith('.pdf');
            return (
              <a key={att.id} href={url} download={name} target="_blank" rel="noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.3rem 0.65rem', background: isPdf ? 'rgba(229,62,62,0.08)' : 'rgba(49,130,206,0.08)', border: `1px solid ${isPdf ? 'rgba(229,62,62,0.25)' : 'rgba(49,130,206,0.25)'}`, borderRadius: '6px', fontSize: '0.76rem', textDecoration: 'none', color: 'var(--text-primary)' }}>
                {isPdf ? <IconPdf /> : <IconImg />}
                <span style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                <IconDownload />
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ParentAnnouncementsPage() {
  const { t } = useLanguage();

  const [now, setNow] = useState(Date.now());

  /* ── Données séparées par rôle ── */
  const [teacherMsgs,    setTeacherMsgs]    = useState([]);
  const [secretaryMsgs,  setSecretaryMsgs]  = useState([]);
  const [teacherUnread,  setTeacherUnread]  = useState(0);
  const [secretaryUnread, setSecretaryUnread] = useState(0);
  const [loading,        setLoading]        = useState(true);

  const [msgSubTab,   setMsgSubTab]   = useState('teacher');
  const [selectedMsg, setSelectedMsg] = useState(null);


  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiGet('/api/messaging/inbox/?sender_role=teacher'),
      apiGet('/api/messaging/inbox/?sender_role=secretary'),
    ])
      .then(([tData, sData]) => {
        setTeacherMsgs(Array.isArray(tData) ? tData : (tData?.results || []));
        setTeacherUnread(tData?.unread_count ?? 0);
        setSecretaryMsgs(Array.isArray(sData) ? sData : (sData?.results || []));
        setSecretaryUnread(sData?.unread_count ?? 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(id);
  }, []);

  const totalUnread = teacherUnread + secretaryUnread;

  const openMsg = async (msg) => {
    if (!msg.is_read) {
      try {
        await apiGet(`/api/messaging/inbox/${msg.id}/`);
        if (msg.sender_role === 'teacher') {
          setTeacherMsgs((prev) => prev.map((m) => m.id === msg.id ? { ...m, is_read: true } : m));
          setTeacherUnread((n) => Math.max(0, n - 1));
        } else {
          setSecretaryMsgs((prev) => prev.map((m) => m.id === msg.id ? { ...m, is_read: true } : m));
          setSecretaryUnread((n) => Math.max(0, n - 1));
        }
      } catch (_) {}
    }
    setSelectedMsg(msg);
  };

  const accent = msgSubTab === 'teacher' ? '#465fff' : '#059669';

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>
            {t('parent.announcementsPage.title')}
            {totalUnread > 0 && (
              <span style={{ marginInlineStart: '0.6rem', padding: '0.15rem 0.55rem', borderRadius: '999px', background: '#e53e3e', color: '#fff', fontSize: '0.75rem', fontWeight: 700, verticalAlign: 'middle' }}>
                {totalUnread}
              </span>
            )}
          </h1>
          <p className="page-header__sub">{t('parent.announcementsPage.subtitle')}</p>
        </div>
        {selectedMsg && (
          <button type="button" className="btn btn--ghost" onClick={() => setSelectedMsg(null)}>
            <span className="dir-flip">←</span> Retour
          </button>
        )}
      </header>

      {loading ? (
        <p className="empty-msg">{t('common.loadingShort')}</p>
      ) : selectedMsg ? (
        /* ── Vue détail ── */
        <GlassCard style={{ maxWidth: 720 }}>
          <button type="button"
            onClick={() => setSelectedMsg(null)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginBottom: '1.25rem', background: 'none', border: 'none', cursor: 'pointer', color: '#465fff', fontWeight: 600, fontSize: '0.88rem', padding: 0 }}>
            <span className="dir-flip">←</span> Retour
          </button>

          {/* En-tête expéditeur */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.1rem' }}>
            {selectedMsg.sender_photo
              ? <img src={selectedMsg.sender_photo} alt={selectedMsg.sender_name} style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
              : <div style={{ width: 46, height: 46, borderRadius: '50%', flexShrink: 0, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '1.1rem' }}>
                  {(selectedMsg.sender_name || '?')[0].toUpperCase()}
                </div>
            }
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.97rem' }}>{selectedMsg.sender_name || '—'}</p>
              {selectedMsg.sender_role && <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{selectedMsg.sender_role}</p>}
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{fmtFull(selectedMsg.created_at)}</span>
          </div>

          {/* Titre */}
          <h2 style={{ margin: '0 0 0.55rem', fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.25 }}>
            {selectedMsg.subject || t('ui.messages.noSubject')}
          </h2>

          {/* Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {selectedMsg.message_type === 'urgent' && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.15rem 0.5rem', borderRadius: 99, background: '#fee2e2', color: '#dc2626', fontSize: '0.74rem', fontWeight: 700 }}>{t('ui.messages.urgent')}</span>
            )}
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid rgba(0,0,0,0.08)', margin: '0 0 1.1rem' }} />

          {/* Corps */}
          {selectedMsg.body && (
            <p style={{ margin: '0 0 1rem', fontSize: '0.93rem', lineHeight: 1.75, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', color: 'var(--text-primary)' }}>
              {selectedMsg.body}
            </p>
          )}

          {/* Pièces jointes */}
          <AttachmentGrid attachments={selectedMsg.attachments} />

        </GlassCard>
      ) : (
        /* ── Liste avec sous-onglets ── */
        <>
          <div style={{ display: 'flex', gap: 0, marginBottom: '1rem', borderBottom: '2px solid rgba(0,0,0,0.08)' }}>
            {[
              { key: 'teacher',   label: t('ui.messages.fromTeachers'), unread: teacherUnread,   color: '#465fff' },
              { key: 'secretary', label: t('ui.messages.fromDirection'),   unread: secretaryUnread, color: '#059669' },
            ].map(({ key, label, unread, color }) => (
              <button key={key} type="button"
                onClick={() => setMsgSubTab(key)}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.88rem', fontWeight: msgSubTab === key ? 700 : 400, color: msgSubTab === key ? color : 'var(--text-muted)', borderBottom: msgSubTab === key ? `2.5px solid ${color}` : '2.5px solid transparent', marginBottom: '-2px' }}>
                {label}
                {unread > 0 && <span style={{ padding: '0.05rem 0.4rem', borderRadius: 99, background: color, color: '#fff', fontSize: '0.68rem', fontWeight: 700 }}>{unread}</span>}
              </button>
            ))}
          </div>

          {(() => {
            const list = msgSubTab === 'teacher' ? teacherMsgs : secretaryMsgs;
            const emptyLabel = msgSubTab === 'teacher' ? t('ui.messages.noTeacherMsg') : t('ui.messages.noDirectionMsg');
            if (list.length === 0) return (
              <GlassCard>
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2.5rem 0', fontSize: '0.9rem' }}>{emptyLabel}</p>
              </GlassCard>
            );
            return (
              <GlassCard style={{ padding: 0 }}>
                {list.map((msg, idx) => {
                  const urgent = msg.message_type === 'urgent';
                  return (
                    <div key={msg.id} onClick={() => openMsg(msg)}
                      style={{ display: 'flex', gap: '0.85rem', padding: '0.85rem 1.1rem', cursor: 'pointer', borderBottom: idx < list.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none', borderInlineStart: `3px solid ${urgent ? '#dc2626' : (msg.is_read ? 'transparent' : accent)}`, transition: 'background 0.12s' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.025)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      {msg.sender_photo
                        ? <img src={msg.sender_photo} alt={msg.sender_name} style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                        : <div style={{ width: 42, height: 42, borderRadius: '50%', flexShrink: 0, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '1rem' }}>{(msg.sender_name || '?')[0].toUpperCase()}</div>
                      }
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.12rem' }}>
                          {!msg.is_read && <span style={{ width: 7, height: 7, borderRadius: '50%', background: accent, flexShrink: 0 }} />}
                          <span style={{ fontWeight: msg.is_read ? 500 : 700, fontSize: '0.88rem' }}>{msg.sender_name || '—'}</span>
                          {urgent && <span style={{ fontSize: '0.68rem', padding: '0.05rem 0.35rem', borderRadius: 99, background: '#fee2e2', color: '#dc2626', fontWeight: 700 }}>{t('ui.messages.urgent')}</span>}
                        </div>
                        <p style={{ margin: '0 0 0.15rem', fontWeight: msg.is_read ? 400 : 600, fontSize: '0.85rem' }}>{msg.subject || t('ui.messages.noSubject')}</p>
                        {msg.body && <p style={{ margin: 0, fontSize: '0.79rem', color: 'var(--text-muted)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{msg.body}</p>}
                      </div>
                      <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
                        <span style={{ fontSize: '0.71rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{relativeTime(msg.created_at, now, 'announcementsPage', t)}</span>
                        {msg.attachments?.length > 0 && <span style={{ fontSize: '0.69rem', color: 'var(--text-muted)' }}>📎 {msg.attachments.length}</span>}
                      </div>
                    </div>
                  );
                })}
              </GlassCard>
            );
          })()}
        </>
      )}
    </div>
  );
}
