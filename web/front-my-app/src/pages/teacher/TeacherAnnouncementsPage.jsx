import React, { useMemo } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import GlassCard from '../../components/GlassCard';

export default function TeacherAnnouncementsPage() {
  const { teacherAnnouncements, globalSearch } = useTeacher();

  const q = globalSearch.trim().toLowerCase();

  const items = useMemo(() => {
    if (!q) return teacherAnnouncements;
    return teacherAnnouncements.filter((a) => `${a.title} ${a.body}`.toLowerCase().includes(q));
  }, [teacherAnnouncements, q]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>Annonces</h1>
        <p className="page-header__sub">
          Circulaires et alertes de la direction à l&apos;attention du corps enseignant.
        </p>
      </header>

      {items.length === 0 ? (
        <p className="empty-msg">Aucune annonce.</p>
      ) : (
        <ul className="announcement-feed">
          {items.map((a) => (
            <li key={a.id}>
              <GlassCard className="announcement-card">
                <div className="announcement-card__head">
                  <h2>{a.title}</h2>
                  {a.priority === 'high' && (
                    <span className="status-pill status-pill--overdue">Urgent</span>
                  )}
                </div>
                <p className="announcement-card__body">{a.body}</p>
                <time className="announcement-card__date">
                  {new Date(a.published_at).toLocaleString('fr-FR')}
                </time>
              </GlassCard>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
