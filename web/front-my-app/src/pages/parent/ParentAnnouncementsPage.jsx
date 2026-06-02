import React, { useMemo } from 'react';
import { useParent } from '../../context/ParentContext';
import GlassCard from '../../components/GlassCard';

export default function ParentAnnouncementsPage() {
  const { parentAnnouncements, globalSearch } = useParent();

  const q = globalSearch.trim().toLowerCase();

  const items = useMemo(() => {
    if (!q) return parentAnnouncements;
    return parentAnnouncements.filter(
      (a) => `${a.title} ${a.body}`.toLowerCase().includes(q)
    );
  }, [parentAnnouncements, q]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>Annonces & alertes</h1>
        <p className="page-header__sub">
          Communications de l&apos;administration et du directeur à l&apos;attention des parents.
        </p>
      </header>

      {items.length === 0 ? (
        <p className="empty-msg">Aucune annonce pour le moment.</p>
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
