import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useParent } from '../../context/ParentContext';
import GlassCard from '../../components/GlassCard';

export default function ParentDashboardPage() {
  const {
    school,
    profile,
    myChildren,
    selectedChild,
    parentAnnouncements,
    getChildAttendance,
    getChildGrades,
    homework,
  } = useParent();

  const stats = useMemo(() => {
    const today = '2026-05-20';
    let presentToday = 0;
    let pendingHw = 0;
    myChildren.forEach((c) => {
      const att = getChildAttendance(c.student_id);
      if (att.find((a) => a.date === today && a.status === 'present')) presentToday += 1;
      pendingHw += homework.filter((h) => h.student_id === c.student_id && h.status === 'pending').length;
    });
    return { presentToday, pendingHw };
  }, [myChildren, getChildAttendance, homework]);

  const activeChildSummary = useMemo(() => {
    if (!selectedChild) return null;
    const grades = getChildGrades(selectedChild.student_id);
    const average =
      grades.length > 0
        ? Math.round(
            (grades.reduce((sum, grade) => sum + (grade.score / grade.max_score) * 20, 0) /
              grades.length) *
              10
          ) / 10
        : null;
    let status = 'En suivi';
    if (average != null && average >= 12) status = 'VALID';
    if (average != null && average >= 10 && average < 12) status = 'RATTRAPAGE';
    if (average != null && average < 10) status = 'AJOURNEE';

    const attendance = getChildAttendance(selectedChild.student_id);
    const absences = attendance.filter((row) => row.status === 'absent').length;
    const lates = attendance.filter((row) => row.status === 'late').length;

    return {
      average,
      status,
      absences,
      lates,
    };
  }, [selectedChild, getChildGrades, getChildAttendance]);

  const priorityNotifications = useMemo(() => {
    const list = [];
    myChildren.forEach((child) => {
      const attendance = getChildAttendance(child.student_id).slice(0, 5);
      attendance.forEach((entry) => {
        if (entry.status === 'absent' || entry.status === 'late') {
          list.push({
            id: `att-${child.id}-${entry.id}`,
            type: entry.status === 'absent' ? 'Absence' : 'Retard',
            child: `${child.first_name} ${child.last_name}`,
            date: entry.date,
          });
        }
      });

      homework
        .filter((item) => item.student_id === child.student_id && item.status !== 'submitted')
        .slice(0, 2)
        .forEach((item) => {
          list.push({
            id: `hw-${item.id}`,
            type: 'Devoir',
            child: `${child.first_name} ${child.last_name}`,
            date: item.due_date,
            title: item.title,
          });
        });
    });

    return list.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);
  }, [myChildren, getChildAttendance, homework]);

  return (
    <div className="page dashboard-page">
      <header className="page-header">
        <div>
          <h1>Tableau de bord — Parent</h1>
          <p className="page-header__sub">
            Bienvenue {profile.first_name} — {school.name}. Suivez vos enfants et les communications de
            l&apos;établissement.
          </p>
        </div>
      </header>

      <div className="dash-grid">
        <div className="dash-grid__col dash-grid__col--full">
          <div className="dash-metrics">
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">👨‍👩‍👧</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Mes enfants</span>
                <h4 className="dash-metric__value">{myChildren.length}</h4>
              </div>
            </div>
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">✅</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Présents aujourd&apos;hui</span>
                <h4 className="dash-metric__value">{stats.presentToday}</h4>
              </div>
            </div>
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">📝</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Devoirs en cours</span>
                <h4 className="dash-metric__value">{stats.pendingHw}</h4>
              </div>
            </div>
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">📢</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Annonces</span>
                <h4 className="dash-metric__value">{parentAnnouncements.length}</h4>
              </div>
            </div>
          </div>
        </div>

        <div className="dash-grid__col dash-grid__col--main">
          <GlassCard>
            <h3 className="card-title">Carte enfant actif</h3>
            {!selectedChild ? (
              <p className="empty-msg">Aucun enfant sélectionné.</p>
            ) : (
              <div className="children-cards__item glass-card">
                <div>
                  <strong>
                    {selectedChild.first_name} {selectedChild.last_name}
                  </strong>
                  <p>
                    {selectedChild.grade} — {selectedChild.section}
                  </p>
                  <span className="text-muted">{selectedChild.matricule}</span>
                </div>
                <Link to="/parent/children" className="btn btn--sm btn--primary">
                  Changer
                </Link>
              </div>
            )}
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Résumé académique</h3>
            {!activeChildSummary ? (
              <p className="empty-msg">Résumé indisponible.</p>
            ) : (
              <ul className="news-list">
                <li>
                  <span>Moyenne générale</span>
                  <span className="badge badge--muted">
                    {activeChildSummary.average != null ? `${activeChildSummary.average}/20` : 'N/A'}
                  </span>
                </li>
                <li>
                  <span>Statut</span>
                  <span className="status-pill status-pill--ok">{activeChildSummary.status}</span>
                </li>
                <li>
                  <span>Absences cumulées</span>
                  <span className="badge badge--muted">{activeChildSummary.absences}</span>
                </li>
                <li>
                  <span>Retards cumulés</span>
                  <span className="badge badge--muted">{activeChildSummary.lates}</span>
                </li>
              </ul>
            )}
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Mes enfants</h3>
            <ul className="children-cards">
              {myChildren.map((c) => (
                <li key={c.id} className="children-cards__item glass-card">
                  <div>
                    <strong>
                      {c.first_name} {c.last_name}
                    </strong>
                    <p>
                      {c.grade} — {c.section}
                    </p>
                    <span className="text-muted">{c.matricule}</span>
                  </div>
                  <Link to="/parent/children" className="btn btn--sm btn--primary">
                    Voir le profil
                  </Link>
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>

        <div className="dash-grid__col dash-grid__col--side">
          <GlassCard>
            <h3 className="card-title">Notifications récentes</h3>
            {priorityNotifications.length === 0 ? (
              <p className="empty-msg">Aucune alerte urgente.</p>
            ) : (
              <ul className="news-list">
                {priorityNotifications.map((item) => (
                  <li key={item.id}>
                    <strong>{item.type}</strong>
                    <span>{item.child}</span>
                    {item.title && <span>{item.title}</span>}
                    <span className="text-muted">{item.date}</span>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>

          <GlassCard>
            <h3 className="card-title">Dernières annonces</h3>
            {parentAnnouncements.length === 0 ? (
              <p className="empty-msg">Aucune annonce.</p>
            ) : (
              <ul className="news-list">
                {parentAnnouncements.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <strong>{a.title}</strong>
                    {a.priority === 'high' && <span className="status-pill status-pill--overdue">Urgent</span>}
                  </li>
                ))}
              </ul>
            )}
            <Link to="/parent/announcements" className="link-more">
              Toutes les annonces →
            </Link>
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Actions rapides</h3>
            <ul className="quick-links">
              <li>
                <Link to="/parent/children">Changer enfant actif</Link>
              </li>
              <li>
                <Link to="/parent/academic">Voir bulletin / notes</Link>
              </li>
              <li>
                <Link to="/parent/announcements">Marquer tout lu (annonces)</Link>
              </li>
              <li>
                <Link to="/parent/profile">Mon profil</Link>
              </li>
            </ul>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
