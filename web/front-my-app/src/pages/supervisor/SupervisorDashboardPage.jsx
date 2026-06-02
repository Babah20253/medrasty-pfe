import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useSupervisor } from '../../context/SupervisorContext';
import GlassCard from '../../components/GlassCard';

export default function SupervisorDashboardPage() {
  const {
    profile,
    school,
    supervisedClasses,
    students,
    studentAttendance,
    disciplineNotes,
    sentAnnouncements,
    receivedAnnouncements,
  } = useSupervisor();

  const today = '2026-05-20';
  const absentToday = useMemo(
    () => studentAttendance.filter((a) => a.date === today && a.status === 'absent').length,
    [studentAttendance, today]
  );

  const incidentsWeek = useMemo(() => {
    const since = new Date(today);
    since.setDate(since.getDate() - 7);
    return disciplineNotes.filter((item) => new Date(item.date) >= since).length;
  }, [disciplineNotes, today]);

  const severeIncidents = useMemo(
    () =>
      disciplineNotes
        .filter((item) => item.severity === 'high' || item.severity === 'medium')
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5)
        .map((item) => {
          const student = students.find((s) => s.id === item.student_id);
          return {
            ...item,
            studentName:
              student
                ? `${student.first_name} ${student.last_name}`
                : `Élève #${item.student_id}`,
          };
        }),
    [disciplineNotes, students]
  );

  const absenteeismByClass = useMemo(
    () =>
      supervisedClasses.map((cls) => {
        const classStudents = students.filter((s) => s.class_id === cls.id);
        const absentCount = classStudents.filter((student) =>
          studentAttendance.some(
            (entry) => entry.student_id === student.id && entry.date === today && entry.status === 'absent'
          )
        ).length;
        const rate = classStudents.length ? Math.round((absentCount / classStudents.length) * 100) : 0;
        return {
          id: cls.id,
          name: cls.name,
          absentCount,
          rate,
        };
      }),
    [supervisedClasses, students, studentAttendance, today]
  );

  const announcementPerformance = useMemo(
    () =>
      sentAnnouncements.slice(0, 4).map((item) => {
        const recipients = item.target_classes.reduce((acc, classId) => {
          const classSize = students.filter((student) => student.class_id === classId).length;
          return acc + classSize;
        }, 0);
        return {
          ...item,
          recipients,
        };
      }),
    [sentAnnouncements, students]
  );

  return (
    <div className="page dashboard-page">
      <header className="page-header">
        <div>
          <h1>Tableau de bord — Surveillant</h1>
          <p className="page-header__sub">
            {profile.name} — {profile.assignment} · {school.name}
          </p>
        </div>
      </header>

      <div className="dash-grid">
        <div className="dash-grid__col dash-grid__col--full">
          <div className="dash-metrics">
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">👨‍🎓</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Élèves suivis</span>
                <h4 className="dash-metric__value">{students.length}</h4>
              </div>
            </div>
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">📋</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Absences aujourd&apos;hui</span>
                <h4 className="dash-metric__value">{absentToday}</h4>
              </div>
            </div>
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">⚠️</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Incidents semaine</span>
                <h4 className="dash-metric__value">{incidentsWeek}</h4>
              </div>
            </div>
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">📢</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Annonces envoyées</span>
                <h4 className="dash-metric__value">{sentAnnouncements.length}</h4>
              </div>
            </div>
          </div>
        </div>

        <div className="dash-grid__col dash-grid__col--main">
          <GlassCard>
            <h3 className="card-title">Incidents sévères récents</h3>
            {severeIncidents.length === 0 ? (
              <p className="empty-msg">Aucun incident sévère récent.</p>
            ) : (
              <ul className="news-list">
                {severeIncidents.map((item) => (
                  <li key={item.id}>
                    <strong>{item.studentName}</strong>
                    <span>{item.note}</span>
                    <span className="status-pill status-pill--warning">{item.severity}</span>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Taux d&apos;absentéisme par classe</h3>
            <ul className="news-list">
              {absenteeismByClass.map((item) => (
                <li key={item.id}>
                  <span>{item.name}</span>
                  <span className="badge badge--muted">{item.absentCount} absent(s)</span>
                  <span className="status-pill status-pill--overdue">{item.rate}%</span>
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>

        <div className="dash-grid__col dash-grid__col--side">
          <GlassCard>
            <h3 className="card-title">Actions rapides</h3>
            <ul className="quick-links">
              <li>
                <Link to="/supervisor/students">Nouvelle absence</Link>
              </li>
              <li>
                <Link to="/supervisor/oversight">Nouvel incident</Link>
              </li>
              <li>
                <Link to="/supervisor/announcements">Nouvelle annonce</Link>
              </li>
            </ul>
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Performance annonces</h3>
            {announcementPerformance.length === 0 ? (
              <p className="empty-msg">Aucune annonce envoyée récemment.</p>
            ) : (
              <ul className="news-list">
                {announcementPerformance.map((item) => (
                  <li key={item.id}>
                    <strong>{item.title}</strong>
                    <span className="badge badge--muted">{item.recipients} destinataires</span>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Classes sous ma responsabilité</h3>
            <ul className="children-cards">
              {supervisedClasses.map((c) => (
                <li key={c.id} className="children-cards__item glass-card">
                  <div>
                    <strong>{c.name}</strong>
                    <p>{c.level}</p>
                    <span className="text-muted">
                      {students.filter((s) => s.class_id === c.id).length} élève(s)
                    </span>
                  </div>
                  <Link to="/supervisor/students" className="btn btn--sm btn--primary">
                    Suivre
                  </Link>
                </li>
              ))}
            </ul>
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Annonces reçues</h3>
            <ul className="news-list">
              {receivedAnnouncements.slice(0, 3).map((a) => (
                <li key={a.id}>
                  <strong>{a.title}</strong>
                  {a.priority === 'high' && <span className="status-pill status-pill--overdue">Urgent</span>}
                </li>
              ))}
            </ul>
            <Link to="/supervisor/announcements" className="link-more">
              Communications →
            </Link>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
