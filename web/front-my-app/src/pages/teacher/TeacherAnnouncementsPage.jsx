import React, { useMemo } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';
import { dateLocale } from '../../i18n/dateLocale';

export default function TeacherAnnouncementsPage() {
  const { teacherAnnouncements, globalSearch } = useTeacher();
  const { t } = useLanguage();

  const q = globalSearch.trim().toLowerCase();

  const items = useMemo(() => {
    if (!q) return teacherAnnouncements;
    return teacherAnnouncements.filter((a) => `${a.title} ${a.body}`.toLowerCase().includes(q));
  }, [teacherAnnouncements, q]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('teacher.announcementsPage.title')}</h1>
        <p className="page-header__sub">
          {t('teacher.announcementsPage.subtitle')}
        </p>
      </header>

      {items.length === 0 ? (
        <p className="empty-msg">{t('teacher.announcementsPage.emptyMessage')}</p>
      ) : (
        <ul className="announcement-feed">
          {items.map((a) => (
            <li key={a.id}>
              <GlassCard className="announcement-card">
                <div className="announcement-card__head">
                  <h2>{a.title}</h2>
                  {a.priority === 'high' && (
                    <span className="status-pill status-pill--overdue">{t('teacher.announcementsPage.urgent')}</span>
                  )}
                </div>
                <p className="announcement-card__body">{a.body}</p>
                <time className="announcement-card__date">
                  {new Date(a.published_at).toLocaleString(dateLocale())}
                </time>
              </GlassCard>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
