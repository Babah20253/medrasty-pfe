import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import ManagerAttendanceChart from '../../components/manager/ManagerAttendanceChart';
import ManagerDashboardMetrics from '../../components/manager/ManagerDashboardMetrics';
import ManagerSectionChart from '../../components/manager/ManagerSectionChart';
import { useManager } from '../../context/ManagerContext';
import GlassCard from '../../components/GlassCard';

function KpiCard({ icon, label, value, hint }) {
  return (
    <div className="dash-metric glass-card">
      <div className="dash-metric__icon">{icon}</div>
      <div className="dash-metric__body">
        <span className="dash-metric__label">{label}</span>
        <h4 className="dash-metric__value">{value}</h4>
        {hint && <span className="dash-metric__hint">{hint}</span>}
      </div>
    </div>
  );
}

export default function ManagerDashboardPage() {
  const { school, announcements, transferRequests, students, sections, staff, attendance } = useManager();
  const pending = transferRequests.filter((t) => t.status === 'pending');
  const recentNews = announcements.filter((a) => a.is_published).slice(0, 3);

  const today = useMemo(() => {
    if (attendance.length === 0) return new Date().toISOString().slice(0, 10);
    return attendance.reduce((max, row) => (row.date > max ? row.date : max), attendance[0].date);
  }, [attendance]);

  const activeUsers = useMemo(() => staff.filter((member) => member.is_active).length, [staff]);

  const classProgress = useMemo(
    () =>
      sections
        .map((sec) => {
          const classStudents = students.filter((st) => st.section_id === sec.id);
          const covered = classStudents.filter((st) =>
            attendance.some(
              (a) => a.person_type === 'student' && a.person_id === st.id && a.date === today
            )
          ).length;
          const coverage = classStudents.length ? Math.round((covered / classStudents.length) * 100) : 0;
          return { id: sec.id, name: sec.name, coverage };
        })
        .sort((a, b) => a.coverage - b.coverage),
    [sections, students, attendance, today]
  );

  const recentSignals = useMemo(() => {
    const absentOrLate = attendance
      .filter((a) => a.person_type === 'student' && a.date === today && a.status !== 'present')
      .slice(0, 5);
    return absentOrLate.map((event) => {
      const student = students.find((st) => st.id === event.person_id);
      const className = sections.find((sec) => sec.id === student?.section_id)?.name || 'Classe inconnue';
      return {
        id: event.id,
        label: `${student?.first_name || ''} ${student?.last_name || ''}`.trim() || `Élève #${event.person_id}`,
        className,
        status: event.status,
      };
    });
  }, [attendance, students, sections, today]);

  const teamActivity = useMemo(() => {
    const activities = [
      ...announcements.map((item) => ({
        id: `ann-${item.id}`,
        date: item.created_at || item.published_at || '',
        text: `Annonce: ${item.title}`,
      })),
      ...transferRequests.map((item) => ({
        id: `tr-${item.id}`,
        date: item.requested_at || '',
        text: `Demande changement élève #${item.student_id}`,
      })),
    ];
    return activities
      .filter((item) => item.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);
  }, [announcements, transferRequests]);

  return (
    <div className="page dashboard-page">
      <header className="page-header">
        <div>
          <h1>Tableau de bord — Directeur</h1>
          <p className="page-header__sub">
            {school.name} ({school.code}) — supervision, validation et pilotage de l&apos;établissement
          </p>
        </div>
      </header>

      <div className="dash-grid">
        <div className="dash-grid__col dash-grid__col--full">
          <div className="dash-metrics">
            <KpiCard icon="👥" label="Effectif élèves" value={students.length} hint="inscrits actifs" />
            <KpiCard icon="🏫" label="Classes" value={sections.length} hint="structures suivies" />
            <KpiCard icon="🧑‍💼" label="Utilisateurs actifs" value={activeUsers} hint="staff actif" />
            <KpiCard icon="⏳" label="Demandes en attente" value={pending.length} hint="à arbitrer" />
          </div>
        </div>

        <div className="dash-grid__col dash-grid__col--full">
          <ManagerDashboardMetrics />
        </div>

        <div className="dash-grid__col dash-grid__col--side">
          <ManagerSectionChart />
        </div>

        <div className="dash-grid__col dash-grid__col--main">
          <ManagerAttendanceChart />
        </div>

        <div className="dash-grid__col dash-grid__col--side">
          <GlassCard>
            <h3 className="card-title">Actions rapides</h3>
            <ul className="quick-links">
              <li>
                <Link to="/manager/eleves">Élèves & transferts</Link>
              </li>
              <li>
                <Link to="/manager/personnel">Gestion du personnel</Link>
              </li>
              <li>
                <Link to="/manager/classes">Classes & affectations</Link>
              </li>
              <li>
                <Link to="/manager/presence">Suivi des présences</Link>
              </li>
              <li>
                <Link to="/manager/annonces">Annonces publiques</Link>
              </li>
            </ul>
          </GlassCard>
        </div>

        <div className="dash-grid__col dash-grid__col--main">
          <GlassCard>
            <h3 className="card-title">Bloc validation prioritaire</h3>
            {pending.length === 0 ? (
              <p className="empty-msg">Aucune demande de transfert en attente.</p>
            ) : (
              <ul className="pending-list">
                {pending.map((t) => (
                  <li key={t.id}>
                    Élève #{t.student_id} • {sections.find((s) => s.id === t.from_section_id)?.name || 'N/A'} →{' '}
                    {sections.find((s) => s.id === t.to_section_id)?.name || 'N/A'} —{' '}
                    <Link to="/manager/eleves">traiter</Link>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Dernières annonces publiées</h3>
            {recentNews.length === 0 ? (
              <p className="empty-msg">Aucune annonce.</p>
            ) : (
              <ul className="news-list">
                {recentNews.map((a) => (
                  <li key={a.id}>
                    <strong>{a.title}</strong>
                    <span className="badge badge--muted">{a.audience}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/manager/annonces" className="link-more">
              Gérer les annonces →
            </Link>
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Progression de suivi par classe</h3>
            <ul className="news-list">
              {classProgress.map((item) => (
                <li key={item.id}>
                  <span>{item.name}</span>
                  <span className="badge badge--muted">{item.coverage}%</span>
                </li>
              ))}
            </ul>
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Activité récente équipe</h3>
            {teamActivity.length === 0 ? (
              <p className="empty-msg">Aucune activité récente.</p>
            ) : (
              <ul className="news-list">
                {teamActivity.map((item) => (
                  <li key={item.id}>
                    <strong>{item.text}</strong>
                    <span className="text-muted">{new Date(item.date).toLocaleDateString('fr-FR')}</span>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>
        </div>

        <div className="dash-grid__col dash-grid__col--side">
          <GlassCard>
            <h3 className="card-title">Absences & incidents récents</h3>
            {recentSignals.length === 0 ? (
              <p className="empty-msg">Aucun signal faible détecté aujourd&apos;hui.</p>
            ) : (
              <ul className="news-list">
                {recentSignals.map((signal) => (
                  <li key={signal.id}>
                    <strong>{signal.label}</strong>
                    <span className="badge badge--muted">{signal.className}</span>
                    <span className="status-pill status-pill--warning">{signal.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
