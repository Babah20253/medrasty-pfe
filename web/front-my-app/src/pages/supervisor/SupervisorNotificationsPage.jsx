import React, { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';
import { apiGet } from '../../utils/api';
import { dateLocale } from '../../i18n/dateLocale';

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const isImageFile = (name) => /\.(png|jpe?g|gif|webp|svg)$/i.test(name || '');

function SenderAvatar({ photo, name, size = 40 }) {
  const initials = (name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  if (photo) return <img src={photo} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />;
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: 'rgba(70,95,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.35, fontWeight: 700, color: '#465fff', flexShrink: 0 }}>
      {initials}
    </div>
  );
}

function UrgentBadge() {
  const { t } = useLanguage();
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.15rem 0.5rem', borderRadius: 99, background: '#fee2e2', color: '#dc2626', fontSize: '0.75rem', fontWeight: 700 }}>
      {t('ui.messages.urgent')}
    </span>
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
  const getName = (att) => att.filename || att.name || '';
  const getUrl  = (att) => att.file   || att.url  || '';
  const images = attachments.filter((a) => isImageFile(getName(a)));
  const files  = attachments.filter((a) => !isImageFile(getName(a)));
  return (
    <div style={{ marginTop: '1rem' }}>
      {images.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.6rem', marginBottom: files.length ? '0.85rem' : 0 }}>
          {images.map((att) => (
            <div key={att.id} style={{ position: 'relative', borderRadius: '0.6rem', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.1)', background: '#f0f0f4' }}>
              <a href={getUrl(att)} target="_blank" rel="noreferrer" style={{ display: 'block' }}>
                <img src={getUrl(att)} alt={getName(att)} style={{ width: '100%', height: 130, objectFit: 'cover', display: 'block' }} />
              </a>
              <a href={getUrl(att)} download={getName(att)}
                style={{ position: 'absolute', bottom: 6, insetInlineEnd: 6, display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.6rem', borderRadius: '0.4rem', background: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: '0.72rem', fontWeight: 600, textDecoration: 'none', backdropFilter: 'blur(4px)' }}>
                <DownloadIcon /> {t('common.downloadFile')}
              </a>
              <div style={{ padding: '0.3rem 0.45rem', background: 'rgba(0,0,0,0.04)', borderTop: '1px solid rgba(0,0,0,0.07)' }}>
                <p style={{ margin: 0, fontSize: '0.7rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--color-muted)' }}>{getName(att)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      {files.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {files.map((att) => {
            const isPdf = getName(att).toLowerCase().endsWith('.pdf');
            return (
              <a key={att.id} href={getUrl(att)} download={getName(att)} target="_blank" rel="noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', borderRadius: '0.5rem', border: '1px solid rgba(70,95,255,0.25)', background: 'rgba(70,95,255,0.05)', fontSize: '0.83rem', fontWeight: 600, textDecoration: 'none', color: '#465fff' }}>
                <span style={{ fontSize: '1.1rem' }}>{isPdf ? '📄' : '📎'}</span>
                <span style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{getName(att)}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.72rem', background: '#465fff', color: '#fff', borderRadius: 99, padding: '0.15rem 0.5rem' }}>
                  <DownloadIcon /> {t('common.open')}
                </span>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Vue détail ── */
function MessageDetail({ msg, onBack }) {
  const { t } = useLanguage();
  const urgent = msg.message_type === 'urgent';
  return (
    <GlassCard style={{ maxWidth: 720 }}>
      <button type="button" onClick={onBack}
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginBottom: '1.25rem', background: 'none', border: 'none', cursor: 'pointer', color: '#465fff', fontWeight: 600, fontSize: '0.88rem', padding: 0 }}>
        <span className="dir-flip">←</span> {t('common.back')}
      </button>

      {/* En-tête expéditeur */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.1rem' }}>
        <SenderAvatar photo={msg.sender_photo} name={msg.sender_name} size={46} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: '0.97rem' }}>{msg.sender_name || t('ui.messages.sender')}</p>
          {msg.sender_role && (
            <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{msg.sender_role}</p>
          )}
        </div>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{fmtDate(msg.created_at)}</span>
      </div>

      {/* Sujet */}
      <h2 style={{ margin: '0 0 0.55rem', fontSize: '1.4rem', fontWeight: 800, lineHeight: 1.25 }}>
        {msg.subject || t('ui.messages.noSubject')}
      </h2>

      {/* Badges */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {urgent && <UrgentBadge />}
        {msg.message_type && msg.message_type !== 'urgent' && (
          <span style={{ fontSize: '0.76rem', padding: '0.18rem 0.55rem', borderRadius: 99, background: 'rgba(70,95,255,0.1)', color: '#465fff', fontWeight: 600 }}>
            {msg.message_type}
          </span>
        )}
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid rgba(0,0,0,0.08)', margin: '0 0 1.1rem' }} />

      {/* Corps */}
      {msg.body && (
        <p style={{ margin: '0 0 1rem', fontSize: '0.93rem', lineHeight: 1.75, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: 'break-word', color: 'var(--text-primary)' }}>
          {msg.body}
        </p>
      )}

      {/* Pièces jointes */}
      <AttachmentGrid attachments={msg.attachments} />
    </GlassCard>
  );
}

export default function SupervisorNotificationsPage() {
  const { addToast } = useToast();
  const { t } = useLanguage();

  const [messages,    setMessages]    = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading,     setLoading]     = useState(true);
  const [markingAll,  setMarkingAll]  = useState(false);

  /* Filtres */
  const [typeFilter, setTypeFilter]   = useState('');
  const [readFilter, setReadFilter]   = useState('');
  const [searchQ,    setSearchQ]      = useState('');

  /* Vue détail */
  const [selectedMsg, setSelectedMsg] = useState(null);

  const fetchInbox = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (typeFilter) p.set('type',    typeFilter);
      if (readFilter) p.set('is_read', readFilter);
      const data = await apiGet(`/api/messaging/inbox/${p.toString() ? `?${p}` : ''}`);
      setUnreadCount(data?.unread_count ?? 0);
      setMessages(data?.results || (Array.isArray(data) ? data : []));
    } catch {
      addToast(t('supervisor.notificationsPage.errorLoad'), 'error');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, readFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchInbox(); }, [fetchInbox]);

  const markRead = async (msg) => {
    if (msg.is_read) return msg;
    try {
      await apiGet(`/api/messaging/inbox/${msg.id}/`);
      setMessages((prev) => prev.map((m) => m.id === msg.id ? { ...m, is_read: true } : m));
      setUnreadCount((n) => Math.max(0, n - 1));
      return { ...msg, is_read: true };
    } catch { return msg; }
  };

  const openMessage = async (msg) => {
    const updated = await markRead(msg);
    setSelectedMsg(updated);
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      const unread = messages.filter((m) => !m.is_read);
      await Promise.all(unread.map((m) => apiGet(`/api/messaging/inbox/${m.id}/`)));
      setMessages((prev) => prev.map((m) => ({ ...m, is_read: true })));
      setUnreadCount(0);
      addToast(t('supervisor.notificationsPage.toastAllRead'));
    } catch (err) {
      addToast(err?.message || t('supervisor.notificationsPage.errorMarkAll'), 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  const filtered = messages.filter((m) => {
    if (!searchQ) return true;
    const q = searchQ.toLowerCase();
    return (m.subject || '').toLowerCase().includes(q) || (m.sender_name || '').toLowerCase().includes(q) || (m.body || '').toLowerCase().includes(q);
  });

  if (selectedMsg) return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('supervisor.notificationsPage.title')}</h1>
          <p className="page-header__sub">{t('supervisor.notificationsPage.subtitle')}</p>
        </div>
      </header>
      <MessageDetail msg={selectedMsg} onBack={() => setSelectedMsg(null)} />
    </div>
  );

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>
            {t('supervisor.notificationsPage.title')}
            {unreadCount > 0 && (
              <span style={{ marginInlineStart: '0.6rem', padding: '0.15rem 0.55rem', borderRadius: 999, background: '#465fff', color: '#fff', fontSize: '0.75rem', fontWeight: 700, verticalAlign: 'middle' }}>
                {unreadCount}
              </span>
            )}
          </h1>
          <p className="page-header__sub">{t('supervisor.notificationsPage.subtitle')}</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn--ghost" onClick={markAllRead} disabled={markingAll}>
            {markingAll ? t('supervisor.notificationsPage.btnMarkingAll') : t('supervisor.notificationsPage.btnMarkAllRead')}
          </button>
        )}
      </header>

      {/* Filtres */}
      <GlassCard style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem', padding: '0.75rem 1rem', alignItems: 'center' }}>
        <input
          className="search-input"
          placeholder={t('supervisor.notificationsPage.placeholderSearch')}
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          style={{ minWidth: 200, flex: '1 1 200px' }}
        />
        <select className="search-input" style={{ minWidth: 140 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">{t('common.allTypes')}</option>
          <option value="urgent">{t('common.urgent')}</option>
          <option value="normal">{t('common.normal')}</option>
        </select>
        <select className="search-input" style={{ minWidth: 130 }} value={readFilter} onChange={(e) => setReadFilter(e.target.value)}>
          <option value="">{t('common.all')}</option>
          <option value="false">{t('common.unread')}</option>
          <option value="true">{t('common.read')}</option>
        </select>
        {(searchQ || typeFilter || readFilter) && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setSearchQ(''); setTypeFilter(''); setReadFilter(''); }}>
            {t('supervisor.notificationsPage.btnReset')}
          </button>
        )}
        <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {t('supervisor.notificationsPage.notifCount')?.replace('{count}', filtered.length) || `${filtered.length} notification(s)`}
        </span>
      </GlassCard>

      {/* Liste */}
      {loading ? (
        <p style={{ color: 'var(--text-muted)', padding: '2rem' }}>{t('supervisor.notificationsPage.loading')}</p>
      ) : filtered.length === 0 ? (
        <GlassCard>
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2.5rem 0', fontSize: '0.9rem' }}>
            {t('supervisor.notificationsPage.noNotifications')}
          </p>
        </GlassCard>
      ) : (
        <GlassCard style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filtered.map((msg, idx) => {
              const urgent   = msg.message_type === 'urgent';
              const isUnread = !msg.is_read;
              return (
                <div
                  key={msg.id}
                  onClick={() => openMessage(msg)}
                  style={{
                    display: 'flex',
                    gap: '0.85rem',
                    padding: '0.9rem 1rem',
                    cursor: 'pointer',
                    borderBottom: idx < filtered.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none',
                    borderInlineStart: `3px solid ${urgent ? '#dc2626' : (isUnread ? '#465fff' : 'transparent')}`,
                    background: isUnread ? 'rgba(70,95,255,0.025)' : 'transparent',
                    transition: 'background 0.12s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(70,95,255,0.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = isUnread ? 'rgba(70,95,255,0.025)' : 'transparent'}
                >
                  <SenderAvatar photo={msg.sender_photo} name={msg.sender_name} size={40} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {/* Ligne 1 : sujet + badges + date */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem', flexWrap: 'wrap' }}>
                      {isUnread && <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#465fff', flexShrink: 0 }} />}
                      <span style={{ fontWeight: isUnread ? 700 : 500, fontSize: '0.9rem', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {msg.subject || t('ui.messages.noSubject')}
                      </span>
                      {urgent && <UrgentBadge />}
                      <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', marginInlineStart: 'auto' }}>{fmtDate(msg.created_at)}</span>
                    </div>

                    {/* Ligne 2 : expéditeur */}
                    {msg.sender_name && (
                      <p style={{ margin: '0 0 0.15rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {t('supervisor.notificationsPage.from') || 'De'} {msg.sender_name}
                      </p>
                    )}

                    {/* Ligne 3 : aperçu corps */}
                    {msg.body && (
                      <p style={{ margin: '0 0 0.2rem', fontSize: '0.83rem', color: 'var(--text-muted)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                        {msg.body}
                      </p>
                    )}

                    {/* Ligne 4 : pièces jointes */}
                    {msg.attachments?.length > 0 && (
                      <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        📎 {t('ui.secMsg.files', { n: msg.attachments.length })}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
