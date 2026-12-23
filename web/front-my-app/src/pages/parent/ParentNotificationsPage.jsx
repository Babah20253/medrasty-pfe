import React, { useMemo, useState } from 'react';
import { useParent } from '../../context/ParentContext';
import GlassCard from '../../components/GlassCard';
import { useLanguage } from '../../context/LanguageContext';

function timeAgo(dateStr, t) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins < 1)  return t('ui.parentNotif.justNow');
  if (mins < 60) return t('ui.parentNotif.minutesAgo', { n: mins });
  if (hours < 24) return t('ui.parentNotif.hoursAgo', { n: hours });
  return t('ui.parentNotif.daysAgo', { n: days });
}

function alertLevel(neededScore) {
  if (neededScore == null) return 'warning';
  if (neededScore > 20)  return 'impossible';
  if (neededScore >= 15) return 'danger';
  return 'warning';
}

const LEVEL_STYLES = {
  warning: {
    icon: '⚠️',
    border: '#f59e0b',
    bg: 'rgba(245,158,11,0.08)',
    badge: { background: 'rgba(245,158,11,0.15)', color: '#b45309', border: '1px solid rgba(245,158,11,0.3)' },
    labelKey: 'ui.parentNotif.levelWarning',
  },
  danger: {
    icon: '⚠️',
    border: '#ef4444',
    bg: 'rgba(239,68,68,0.08)',
    badge: { background: 'rgba(239,68,68,0.15)', color: '#b91c1c', border: '1px solid rgba(239,68,68,0.3)' },
    labelKey: 'ui.parentNotif.levelDanger',
  },
  impossible: {
    icon: '🚨',
    border: '#7f1d1d',
    bg: 'rgba(127,29,29,0.10)',
    badge: { background: 'rgba(127,29,29,0.18)', color: '#7f1d1d', border: '1px solid rgba(127,29,29,0.3)' },
    labelKey: 'ui.parentNotif.levelImpossible',
  },
};

function GradeAlertCard({ notif, onRead }) {
  const { t } = useLanguage();
  const level  = alertLevel(notif.metadata?.needed_score);
  const styles = LEVEL_STYLES[level];
  const isUnread = !notif.is_read;

  return (
    <div
      onClick={() => isUnread && onRead(notif.id)}
      style={{
        borderRadius: 12,
        border: `1.5px solid ${isUnread ? styles.border : 'var(--border-color, rgba(0,0,0,0.08))'}`,
        background: isUnread ? styles.bg : 'var(--card-bg, rgba(255,255,255,0.6))',
        padding: '1rem 1.25rem',
        cursor: isUnread ? 'pointer' : 'default',
        transition: 'all 0.18s',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {isUnread && (
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: styles.border, flexShrink: 0, display: 'inline-block' }} />
          )}
          <span style={{ fontSize: '1.05rem' }}>{styles.icon}</span>
          <span style={{ fontWeight: isUnread ? 700 : 600, fontSize: '0.92rem' }}>
            {notif.title || t('ui.parentNotif.gradeAlert')}
          </span>
          <span style={{ ...styles.badge, fontSize: '0.7rem', fontWeight: 700, padding: '0.1rem 0.5rem', borderRadius: 999 }}>
            {t(styles.labelKey)}
          </span>
        </div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
          {timeAgo(notif.created_at, t)}
        </span>
      </div>

      {notif.student?.full_name && (
        <p style={{ margin: '0 0 0.35rem', fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          {t('ui.parentNotif.student', { name: notif.student.full_name })}
        </p>
      )}

      {notif.message && (
        <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
          {notif.message}
        </p>
      )}

      {notif.metadata?.needed_score != null && (
        <div style={{ marginTop: '0.6rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {notif.metadata.needed_score > 20 ? (
            <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', borderRadius: 999, ...LEVEL_STYLES.impossible.badge }}>
              {t('ui.parentNotif.impossible')}
            </span>
          ) : (
            <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', borderRadius: 999, ...styles.badge }}>
              {t('ui.parentNotif.neededScore', { score: notif.metadata.needed_score })}
            </span>
          )}
        </div>
      )}

      {isUnread && (
        <p style={{ margin: '0.5rem 0 0', fontSize: '0.72rem', color: styles.border }}>
          {t('ui.parentNotif.clickToRead')}
        </p>
      )}
    </div>
  );
}

function OtherNotifCard({ notif, onRead }) {
  const { t } = useLanguage();
  const isUnread = !notif.is_read;
  return (
    <GlassCard
      style={{
        padding: '1rem 1.25rem',
        borderInlineStart: isUnread ? '3px solid var(--color-primary,#465fff)' : undefined,
        cursor: isUnread ? 'pointer' : 'default',
      }}
      onClick={() => isUnread && onRead(notif.id)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.35rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {isUnread && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-primary,#465fff)', flexShrink: 0 }} />}
          <p style={{ margin: 0, fontWeight: isUnread ? 700 : 500, fontSize: '0.92rem' }}>{notif.title || '—'}</p>
        </div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{timeAgo(notif.created_at, t)}</span>
      </div>
      {notif.message && (
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{notif.message}</p>
      )}
    </GlassCard>
  );
}

export default function ParentNotificationsPage() {
  const { eventNotifications, gradeAlerts, unreadGradeAlertCount, markNotificationRead, loading } = useParent();
  const { t } = useLanguage();

  const [filter, setFilter] = useState('all'); // 'all' | 'grade' | 'unread'

  const allNotifs = useMemo(
    () => [...eventNotifications].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [eventNotifications]
  );

  const displayed = useMemo(() => {
    if (filter === 'grade')  return allNotifs.filter((n) => n.category === 'grade');
    if (filter === 'unread') return allNotifs.filter((n) => !n.is_read);
    return allNotifs;
  }, [allNotifs, filter]);

  const unreadTotal = useMemo(() => allNotifs.filter((n) => !n.is_read).length, [allNotifs]);

  if (loading) return <div className="page"><p style={{ color: 'var(--text-muted)', padding: '2rem' }}>{t('common.loading')}</p></div>;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {t('ui.parentNotif.title')}
            {unreadTotal > 0 && (
              <span style={{ padding: '0.15rem 0.55rem', borderRadius: 999, background: '#e53e3e', color: '#fff', fontSize: '0.75rem', fontWeight: 700 }}>
                {unreadTotal}
              </span>
            )}
          </h1>
          <p className="page-header__sub">{t('ui.parentNotif.subtitle')}</p>
        </div>
      </header>

      {/* Filtres */}
      <GlassCard style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem', padding: '0.75rem 1rem' }}>
        {[
          { key: 'all',    label: t('ui.parentNotif.filterAll', { n: allNotifs.length }) },
          { key: 'grade',  label: t('ui.parentNotif.filterGrade', { n: gradeAlerts.length }) },
          { key: 'unread', label: t('ui.parentNotif.filterUnread', { n: unreadTotal }) },
        ].map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className={`btn btn--sm ${filter === key ? 'btn--primary' : 'btn--ghost'}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </GlassCard>

      {/* Alerte récapitulative si des alertes notes non lues */}
      {unreadGradeAlertCount > 0 && filter !== 'grade' && (
        <div style={{
          marginBottom: '1.25rem',
          padding: '0.85rem 1.1rem',
          borderRadius: 10,
          background: 'rgba(245,158,11,0.1)',
          border: '1.5px solid rgba(245,158,11,0.35)',
          display: 'flex', alignItems: 'center', gap: '0.75rem',
        }}>
          <span style={{ fontSize: '1.2rem' }}>⚠️</span>
          <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#92400e' }}>
            {t(unreadGradeAlertCount > 1 ? 'ui.parentNotif.unreadAlertsMany' : 'ui.parentNotif.unreadAlertsOne', { n: unreadGradeAlertCount })} —{' '}
            <button type="button" onClick={() => setFilter('grade')} style={{ background: 'none', border: 'none', padding: 0, color: '#b45309', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline', fontSize: 'inherit' }}>
              {t('ui.parentNotif.viewAlerts')}
            </button>
          </p>
        </div>
      )}

      {/* Liste */}
      {displayed.length === 0 ? (
        <GlassCard>
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2.5rem 0', fontSize: '0.9rem' }}>
            {t('ui.parentNotif.empty')}
          </p>
        </GlassCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {displayed.map((notif) =>
            notif.category === 'grade' ? (
              <GradeAlertCard key={notif.id} notif={notif} onRead={markNotificationRead} />
            ) : (
              <OtherNotifCard key={notif.id} notif={notif} onRead={markNotificationRead} />
            )
          )}
        </div>
      )}
    </div>
  );
}
