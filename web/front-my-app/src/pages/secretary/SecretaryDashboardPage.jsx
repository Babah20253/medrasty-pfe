import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import GlassCard from '../../components/GlassCard';

function MetricCard({ icon, label, value, hint }) {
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

export default function SecretaryDashboardPage() {
  const { school, students, parents, teachers, supervisors, sections } = useSecretary();

  const incompleteFiles = useMemo(
    () =>
      students.filter(
        (student) =>
          !student.matricule ||
          !student.section_id ||
          !student.parent_ids ||
          student.parent_ids.length === 0
      ).length,
    [students]
  );

  const pendingRequests = useMemo(
    () => students.filter((student) => !student.address || !student.enrollment_date).length,
    [students]
  );

  const overloadedClasses = useMemo(
    () =>
      sections.filter(
        (section) => students.filter((student) => student.section_id === section.id).length > 35
      ).length,
    [sections, students]
  );

  const todayTasks = useMemo(() => {
    const tasks = [];
    if (incompleteFiles > 0) tasks.push(`Compléter ${incompleteFiles} dossier(s) incomplet(s)`);
    const studentsWithoutParent = students.filter(
      (student) => !student.parent_ids || student.parent_ids.length === 0
    ).length;
    if (studentsWithoutParent > 0) {
      tasks.push(`Lier ${studentsWithoutParent} élève(s) à un parent`);
    }
    if (overloadedClasses > 0) {
      tasks.push(`Vérifier ${overloadedClasses} classe(s) surchargée(s)`);
    }
    if (tasks.length === 0) tasks.push('Aucune tâche critique aujourd&apos;hui.');
    return tasks;
  }, [incompleteFiles, students, overloadedClasses]);

  const recentOperations = useMemo(
    () =>
      [...students]
        .sort((a, b) => new Date(b.enrollment_date || 0) - new Date(a.enrollment_date || 0))
        .slice(0, 5)
        .map((student) => ({
          id: student.id,
          label: `${student.first_name} ${student.last_name}`,
          section: sections.find((sec) => sec.id === student.section_id)?.name || 'Classe non assignée',
          date: student.enrollment_date || 'Date non renseignée',
        })),
    [students, sections]
  );

  return (
    <div className="page dashboard-page">
      <header className="page-header">
        <div>
          <h1>Tableau de bord — Secrétariat</h1>
          <p className="page-header__sub">
            {school.name} — saisie et mise à jour des dossiers élèves, parents, enseignants et
            surveillants
          </p>
        </div>
      </header>

      <div className="dash-grid">
        <div className="dash-grid__col dash-grid__col--full">
          <div className="dash-metrics">
            <MetricCard icon="🗂️" label="Dossiers créés" value={students.length} hint="actifs" />
            <MetricCard icon="⚠️" label="Dossiers incomplets" value={incompleteFiles} hint="à compléter" />
            <MetricCard icon="⏳" label="Demandes en attente" value={pendingRequests} hint="administratif" />
            <MetricCard icon="🏫" label="Classes surchargées" value={overloadedClasses} hint="à surveiller" />
            <MetricCard icon="👪" label="Parents / tuteurs" value={parents.length} hint="comptes liés" />
            <MetricCard icon="👩‍🏫" label="Enseignants" value={teachers.length} hint="corps enseignant" />
            <MetricCard icon="🛡️" label="Surveillants" value={supervisors.length} hint="encadrement" />
          </div>
        </div>

        <div className="dash-grid__col dash-grid__col--main">
          <GlassCard>
            <h3 className="card-title">Tâches du jour</h3>
            <ul className="quick-links">
              {todayTasks.map((task) => (
                <li key={task}>{task}</li>
              ))}
            </ul>
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Actions rapides</h3>
            <ul className="quick-links">
              <li>
                <Link to="/secretary/eleves">Créer ou modifier un dossier élève</Link>
              </li>
              <li>
                <Link to="/secretary/parents">Lier parents et enfants</Link>
              </li>
              <li>
                <Link to="/secretary/teachers">Documenter les enseignants</Link>
              </li>
              <li>
                <Link to="/secretary/supervisors">Gérer les surveillants</Link>
              </li>
            </ul>
          </GlassCard>

          <GlassCard style={{ marginTop: '1rem' }}>
            <h3 className="card-title">Demandes / opérations récentes</h3>
            {recentOperations.length === 0 ? (
              <p className="empty-msg">Aucune opération récente.</p>
            ) : (
              <ul className="news-list">
                {recentOperations.map((item) => (
                  <li key={item.id}>
                    <strong>{item.label}</strong>
                    <span>{item.section}</span>
                    <span className="text-muted">{item.date}</span>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>
        </div>

        <div className="dash-grid__col dash-grid__col--side">
          <GlassCard>
            <h3 className="card-title">Répartition par classe</h3>
            <ul className="news-list">
              {sections.map((sec) => (
                <li key={sec.id}>
                  <span>{sec.name}</span>
                  <span className="badge badge--muted">
                    {students.filter((s) => s.section_id === sec.id).length} élèves
                  </span>
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
