export type RoleId =
  | 'super-admin'
  | 'directeur'
  | 'secretary'
  | 'supervisor'
  | 'teacher'
  | 'parent';

export type RoleAccent =
  | 'violet'
  | 'blue'
  | 'emerald'
  | 'orange'
  | 'cyan'
  | 'rose';

export type RoleConfig = {
  id: RoleId;
  label: string;
  portalTitle: string;
  portalDescription: string;
  icon: string;
  href: string;
  accent: RoleAccent;
  dashboardTitle: string;
  dashboardHighlights: string[];
};

export const ROLES: RoleConfig[] = [
  {
    id: 'super-admin',
    label: 'Super Admin',
    portalTitle: 'Portail Super Admin',
    portalDescription: 'Configuration globale & contrôle total',
    icon: '🛡',
    href: '/super-admin/',
    accent: 'violet',
    dashboardTitle: 'Tableau de bord Super Admin',
    dashboardHighlights: [
      'Utilisateurs & permissions',
      'Paramètres système',
      'Journaux d’audit',
    ],
  },
  {
    id: 'directeur',
    label: 'Directeur',
    portalTitle: 'Portail Directeur',
    portalDescription: 'Pilotage stratégique de l’établissement',
    icon: '🏢',
    href: '/directeur/',
    accent: 'blue',
    dashboardTitle: 'Tableau de bord Directeur',
    dashboardHighlights: [
      'Vue établissement',
      'Indicateurs clés',
      'Décisions & rapports',
    ],
  },
  {
    id: 'secretary',
    label: 'Secrétaire',
    portalTitle: 'Portail Secrétaire',
    portalDescription: 'Gestion administrative & inscriptions',
    icon: '📋',
    href: '/secretary/',
    accent: 'emerald',
    dashboardTitle: 'Tableau de bord Secrétaire',
    dashboardHighlights: [
      'Inscriptions & dossiers',
      'Planning administratif',
      'Documents officiels',
    ],
  },
  {
    id: 'supervisor',
    label: 'Superviseur',
    portalTitle: 'Portail Superviseur',
    portalDescription: 'Suivi & supervision académique',
    icon: '👁',
    href: '/supervisor/',
    accent: 'orange',
    dashboardTitle: 'Tableau de bord Superviseur',
    dashboardHighlights: [
      'Suivi des classes',
      'Alertes pédagogiques',
      'Contrôle qualité',
    ],
  },
  {
    id: 'teacher',
    label: 'Enseignant',
    portalTitle: 'Portail Enseignant',
    portalDescription: 'Cours, notes & évaluations',
    icon: '👨‍🏫',
    href: '/teacher/',
    accent: 'cyan',
    dashboardTitle: 'Tableau de bord Enseignant',
    dashboardHighlights: [
      'Cours & emploi du temps',
      'Notes & évaluations',
      'Présence élèves',
    ],
  },
  {
    id: 'parent',
    label: 'Parent',
    portalTitle: 'Portail Parent',
    portalDescription: 'Suivi scolaire & communication',
    icon: '👨‍👩‍👧',
    href: '/parent/',
    accent: 'rose',
    dashboardTitle: 'Tableau de bord Parent',
    dashboardHighlights: [
      'Progrès des enfants',
      'Messages enseignants',
      'Absences & annonces',
    ],
  },
];

export const ACCENT_STYLES: Record<
  RoleAccent,
  {
    border: string;
    bg: string;
    bgMuted: string;
    text: string;
    button: string;
    ring: string;
    hoverMuted: string;
  }
> = {
  violet: {
    border: 'border-violet-500',
    bg: 'bg-violet-500',
    bgMuted: 'bg-violet-50',
    text: 'text-violet-700',
    button: 'bg-violet-500 hover:bg-violet-600',
    ring: 'ring-violet-500',
    hoverMuted: 'hover:bg-violet-50',
  },
  blue: {
    border: 'border-blue-500',
    bg: 'bg-blue-500',
    bgMuted: 'bg-blue-50',
    text: 'text-blue-700',
    button: 'bg-blue-500 hover:bg-blue-600',
    ring: 'ring-blue-500',
    hoverMuted: 'hover:bg-blue-50',
  },
  emerald: {
    border: 'border-emerald-500',
    bg: 'bg-emerald-500',
    bgMuted: 'bg-emerald-50',
    text: 'text-emerald-700',
    button: 'bg-emerald-500 hover:bg-emerald-600',
    ring: 'ring-emerald-500',
    hoverMuted: 'hover:bg-emerald-50',
  },
  orange: {
    border: 'border-orange-500',
    bg: 'bg-orange-500',
    bgMuted: 'bg-orange-50',
    text: 'text-orange-700',
    button: 'bg-orange-500 hover:bg-orange-600',
    ring: 'ring-orange-500',
    hoverMuted: 'hover:bg-orange-50',
  },
  cyan: {
    border: 'border-cyan-500',
    bg: 'bg-cyan-500',
    bgMuted: 'bg-cyan-50',
    text: 'text-cyan-700',
    button: 'bg-cyan-500 hover:bg-cyan-600',
    ring: 'ring-cyan-500',
    hoverMuted: 'hover:bg-cyan-50',
  },
  rose: {
    border: 'border-rose-500',
    bg: 'bg-rose-500',
    bgMuted: 'bg-rose-50',
    text: 'text-rose-700',
    button: 'bg-rose-500 hover:bg-rose-600',
    ring: 'ring-rose-500',
    hoverMuted: 'hover:bg-rose-50',
  },
};

export const getRoleById = (id: RoleId): RoleConfig | undefined =>
  ROLES.find((role) => role.id === id);

export const SYSTEM_FEATURES = [
  {
    title: 'Gestion des utilisateurs',
    description:
      'Comptes, rôles et permissions centralisés pour toute l’équipe.',
  },
  {
    title: 'Notes & évaluations',
    description: 'Saisie, validation et historique des résultats scolaires.',
  },
  {
    title: 'Présence',
    description: 'Suivi des absences et retards en temps réel.',
  },
  {
    title: 'Communication parent–professeur',
    description: 'Messagerie sécurisée entre familles et enseignants.',
  },
  {
    title: 'Rapports & statistiques',
    description: 'Indicateurs et exports pour le pilotage de l’établissement.',
  },
  {
    title: 'Sécurité multi-rôles',
    description:
      'Accès différencié selon six profils avec redirection automatique.',
  },
];
