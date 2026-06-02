import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTeacher } from '../../context/TeacherContext';
import GlassCard from '../../components/GlassCard';

export default function TeacherDashboardPage() {
  const { profile, school, classes, grades, homework, teacherAnnouncements, classStudents, schedule } = useTeacher();

  const draftGrades = useMemo(() => grades.filter((g) => g.status === 'draft').length, [grades]);
  const pendingReviews = useMemo(
    () =>
      homework.reduce(
        (acc, h) => acc + h.submissions.filter((s) => s.status === 'submitted' && s.grade == null).length,
        0
      ),
    [homework]
  );

  const totalStudents = useMemo(() => classStudents.length, [classStudents]);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const enteredToday = useMemo(() => grades.filter((g) => g.updated_at === today).length, [grades, today]);

  const evaluationCoverage = useMemo(() => {
    if (grades.length === 0) return 0;
    const publishedCount = grades.filter((g) => g.status === 'published').length;
    return Math.round((publishedCount / grades.length) * 100);
  }, [grades]);

  const lowCoverageClasses = useMemo(
    () =>
      classes
        .map((item) => {
          const expected = Math.max(item.student_count, 1) * 2;
          const entered = grades.filter((g) => g.class_id === item.id).length;
          const coverage = Math.min(100, Math.round((entered / expected) * 100));
          return { ...item, coverage };
        })
        .filter((item) => item.coverage < 60)
        .sort((a, b) => a.coverage - b.coverage),
    [classes, grades]
  );

  const recentGrades = useMemo(
    () =>
      [...grades]
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        .slice(0, 5)
        .map((item) => {
          const student = classStudents.find((st) => st.id === item.student_id);
          return {
            ...item,
            studentLabel:
              student ? `${student.first_name} ${student.last_name}` : `Étudiant #${item.student_id}`,
            className: classes.find((c) => c.id === item.class_id)?.name || 'Classe inconnue',
          };
        }),
    [grades, classStudents, classes]
  );

  const pedagogicalCalendar = useMemo(() => schedule.slice(0, 5), [schedule]);

  return (
    <div className="page dashboard-page">
      <header className="page-header">
        <div>
          <h1>Tableau de bord — Enseignant</h1>
          <p className="page-header__sub">
            {profile.name} — {profile.subject} · {school.name}
          </p>
        </div>
      </header>

      <div className="dash-grid">
        <div className="dash-grid__col dash-grid__col--full">
          <div className="dash-metrics">
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">📚</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Mes classes</span>
                <h4 className="dash-metric__value">{classes.length}</h4>
              </div>
            </div>
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">👨‍🎓</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Étudiants suivis</span>
                <h4 className="dash-metric__value">{totalStudents}</h4>
              </div>
            </div>
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">📝</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Notes saisies aujourd&apos;hui</span>
                <h4 className="dash-metric__value">{enteredToday}</h4>
              </div>
            </div>
            <div className="dash-metric glass-card">
              <div className="dash-metric__icon">📈</div>
              <div className="dash-metric__body">
                <span className="dash-metric__label">Couverture évaluation</span>
                <h4 className="dash-metric__value">{evaluationCoverage}%</h4>
              </div>
            </div>
          </div>
        </div>

        <div className="dash-grid__col dash-grid__col--main">
          <GlassCard>
            <h3 className="card-title">Classes à faible couverture</h3>
            {lowCoverageClasses.length === 0 ? (
              <p className="empty-msg">Toutes les classes ont une couverture satisfaisante.</p>
            ) : (
              <ul className="children-cards">
                {lowCoverageClasses.map((c) => (
                  <li key={c.id} className="children-cards__item glass-card">
                    <div>
                      <strong>{c.name}</strong>
                      <p>
                        {c.subject} — {c.level}
                      </p>
                      <span className="text-muted">Couverture: {c.coverage}%</span>
                    </div>
                    <Link to="/teacher/grades" className="btn btn--sm btn--primary">
                      Ouvrir cahier
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Activité récente</h3>
            {recentGrades.length === 0 ? (
              <p className="empty-msg">Aucune saisie récente.</p>
            ) : (
              <ul className="news-list">
                {recentGrades.map((item) => (
                  <li key={item.id}>
                    <strong>{item.studentLabel}</strong>
                    <span>
                      {item.className} • {item.type} • {item.score}/{item.max_score}
                    </span>
                    <span className="text-muted">{item.updated_at}</span>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>
        </div>

        <div className="dash-grid__col dash-grid__col--side">
          <GlassCard>
            <h3 className="card-title">Saisie rapide</h3>
            <ul className="quick-links">
              <li>
                <Link to="/teacher/grades">Nouvelle note</Link>
              </li>
              <li>
                <Link to="/teacher/classes">Choisir classe/matière</Link>
              </li>
              <li>
                <Link to="/teacher/homework">Créer un devoir</Link>
              </li>
              <li>
                <Link to="/teacher/announcements">Communication</Link>
              </li>
            </ul>
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Calendrier pédagogique</h3>
            {pedagogicalCalendar.length === 0 ? (
              <p className="empty-msg">Aucun créneau planifié.</p>
            ) : (
              <ul className="news-list">
                {pedagogicalCalendar.map((item) => (
                  <li key={item.id}>
                    <strong>{item.day}</strong>
                    <span>
                      {item.period} • {item.class_name}
                    </span>
                    <span className="text-muted">{item.room}</span>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Suivi enseignant</h3>
            <ul className="quick-links">
              <li>Notes en brouillon: {draftGrades}</li>
              <li>Copies à corriger: {pendingReviews}</li>
              <li>Annonces reçues: {teacherAnnouncements.length}</li>
            </ul>
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Classes & matières assignées</h3>
            <ul className="children-cards">
              {classes.map((c) => (
                <li key={c.id} className="children-cards__item glass-card">
                  <div>
                    <strong>{c.name}</strong>
                    <p>
                      {c.subject} — {c.level}
                    </p>
                    <span className="text-muted">{c.student_count} élève(s)</span>
                  </div>
                  <Link to="/teacher/classes" className="btn btn--sm btn--primary">
                    Ouvrir
                  </Link>
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
