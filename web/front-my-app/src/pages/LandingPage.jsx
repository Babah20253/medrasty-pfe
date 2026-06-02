import React from 'react';
import { useNavigate } from 'react-router-dom';

/* ——— Icônes SVG par rôle ——— */
const icons = {
  admin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
    </svg>
  ),
  manager: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  teacher: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
    </svg>
  ),
  supervisor: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  secretary: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  ),
  parent: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
};

const ROLES = [
  {
    id: 'admin',
    title: 'Super Administrateur',
    desc: 'Gestion globale des institutions, structures académiques et utilisateurs.',
    path: '/admin',
    color: '#465fff',
    bg: 'rgba(70,95,255,0.08)',
  },
  {
    id: 'manager',
    title: "Directeur d'établissement",
    desc: 'Pilotez votre établissement, le personnel et les présences.',
    path: '/manager',
    color: '#12b76a',
    bg: 'rgba(18,183,106,0.08)',
  },
  {
    id: 'teacher',
    title: 'Enseignant',
    desc: 'Gérez vos classes, notes, emplois du temps et devoirs.',
    path: '/teacher',
    color: '#fb6514',
    bg: 'rgba(251,101,20,0.08)',
  },
  {
    id: 'supervisor',
    title: 'Surveillant',
    desc: 'Suivez la présence et supervisez les classes sous votre responsabilité.',
    path: '/supervisor',
    color: '#7592ff',
    bg: 'rgba(117,146,255,0.08)',
  },
  {
    id: 'secretary',
    title: 'Secrétaire',
    desc: 'Gérez les élèves, parents, enseignants et inscriptions.',
    path: '/secretary',
    color: '#0891b2',
    bg: 'rgba(8,145,178,0.08)',
  },
  {
    id: 'parent',
    title: 'Parent',
    desc: 'Suivez la scolarité, les résultats et les annonces de vos enfants.',
    path: '/parent',
    color: '#e6a817',
    bg: 'rgba(230,168,23,0.08)',
  },
];

function ArrowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
    </svg>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="landing">
      {/* ——— Header ——— */}
      <header className="landing__header">
        <div className="landing__brand">
          <img
            src={`${process.env.PUBLIC_URL}/images/logo/logo-icon.svg`}
            alt="Medrasty"
            className="landing__logo"
          />
          <span className="landing__brand-name">Medrasty</span>
        </div>
      </header>

      {/* ——— Hero ——— */}
      <section className="landing__hero">
        <h1 className="landing__title">
          Bienvenue sur <span className="landing__title-accent">Medrasty</span>
        </h1>
        <p className="landing__subtitle">
          Plateforme intégrée de gestion scolaire et universitaire.<br />
          Sélectionnez votre espace de travail pour accéder à votre tableau de bord.
        </p>
      </section>

      {/* ——— Grille des rôles ——— */}
      <main className="landing__grid">
        {ROLES.map((role) => (
          <button
            key={role.id}
            type="button"
            className="role-card"
            onClick={() => navigate(role.path)}
            style={{ '--role-color': role.color, '--role-bg': role.bg }}
          >
            <div className="role-card__icon" style={{ color: role.color, background: role.bg }}>
              {icons[role.id]}
            </div>
            <div className="role-card__body">
              <h2 className="role-card__title">{role.title}</h2>
              <p className="role-card__desc">{role.desc}</p>
            </div>
            <div className="role-card__action" style={{ color: role.color }}>
              <span>Accéder</span>
              <ArrowIcon />
            </div>
          </button>
        ))}
      </main>

      {/* ——— Footer ——— */}
      <footer className="landing__footer">
        <p>© {new Date().getFullYear()} Medrasty — Tous droits réservés</p>
      </footer>
    </div>
  );
}
