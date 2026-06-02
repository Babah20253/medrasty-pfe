# Secretary Dashboard UX/UI Specification

## 1. Presentation du role

Le Secretaire assure l’execution administrative quotidienne.

Objectif principal:
- Gerer inscriptions, dossiers et organisation des classes.
- Creer et maintenir les comptes operationnels autorises.
- Soumettre les demandes de changement au Directeur.

Responsabilites:
- Qualite des donnees etudiants/parents.
- Mise a jour des structures de classes.
- Support administratif enseignants et superviseurs.

Taches quotidiennes:
- Creation et mise a jour etudiants.
- Traitement des dossiers incomplets.
- Preparation des demandes de changement.

---

## 2. Architecture de Navigation

### Sidebar Desktop

- Dashboard
- Etudiants
- Parents
- Classes
- Affectations Pedagogiques
- Utilisateurs
  - Enseignants
  - Superviseurs
  - Parents
- Demandes
  - Changement de Classe
  - Changement de Specialite
- Documents & Pieces
- Parametres
- Profil
- Deconnexion

Justification:
- Navigation orientee flux administratif et saisie continue.

### Navigation Mobile

Bottom Navigation Bar:
- Home
- Etudiants
- Classes
- Plus

Drawer Menu:
- Utilisateurs
- Affectations
- Demandes
- Parametres

Menu Profil:
- Mon Profil
- Modifier le Profil
- Parametres
- Notifications
- Deconnexion

Fonctions immediates:
- Ajouter etudiant
- Rechercher dossier
- Creer demande de changement

---

## 3. Dashboard Principal (Home)

Composants:
- Cartes KPI
Objectif: dossiers crees, dossiers incomplets, demandes en attente, classes surchargees.
Source: etudiants/classes/requests.
Type: stat cards.

- Taches du jour
Objectif: priorisation administrative.
Source: dossiers sans parent, validations manquantes.
Type: checklist panel.

- Demandes recentes
Objectif: suivi et relance direction.
Source: class/specialty change requests.
Type: table compacte.

- Activites recentes
Objectif: tracabilite de saisie.
Type: timeline.

- Actions rapides
Type: quick actions (nouvel etudiant, nouvelle classe, nouvelle demande, nouveau parent).

---

## 4. Pages de Liste

### Liste Etudiants

Recherche:
- Nom
- Numero inscription
- Numero appel

Filtres:
- Classe
- Annee academique
- Type etudiant
- Statut

Tri:
- Nom
- Date creation
- Classe

Colonnes:
- Nom
- Type
- Numero inscription
- Numero appel
- Classe
- Parent
- Statut

Pagination:
- 20/50/100.

Actions:
- Voir
- Modifier
- Desactiver
- Creer demande changement

Etats:
- Vide, chargement, erreur standardises.

### Liste Classes

Recherche:
- Nom classe

Filtres:
- Annee academique
- Statut
- Structure (cycle/niveau ou departement/specialite)

Tri:
- Nom
- Effectif

Colonnes:
- Nom
- Structure
- Capacite
- Effectif
- Statut

Actions:
- Voir
- Modifier
- Affecter enseignant

### Liste Demandes

Recherche:
- Etudiant

Filtres:
- Type
- Statut
- Date

Tri:
- Date creation
- Statut

Colonnes:
- Etudiant
- De
- Vers
- Motif
- Statut
- Date

Actions:
- Voir
- Suivre decision
- Dupliquer demande

---

## 5. Formulaires

### Inscription Etudiant

Section 1: Informations personnelles
- Nom complet
- Genre
- Date naissance

Section 2: Informations academiques
- Annee academique
- Classe
- Type etudiant

Section 3: Informations parentales
Option A:
- Parent existant
Option B:
- Nom parent
- Telephone parent
- Mot de passe parent

Section 4 (Universite): Donnees universitaires
- Numero inscription
- Departement
- Specialite
- Cycle
- Niveau de cycle

Validations:
- Regles exclusives parent existant vs creation.
- Champs universitaires requis en universite.
- Coherence ecole-classe-annee.

Messages d’erreur:
- Contextuels et non techniques.

Comportement UX:
- Etapes progressives.
- Sauvegarde brouillon.
- Resume final avant soumission.

### Formulaire Demande de Changement

Sections:
- Etudiant
- Situation actuelle
- Nouvelle affectation
- Motif
- Pieces jointes

Validations:
- Classe source = classe actuelle etudiant.
- Destination differente et valide.

---

## 6. Pages Details

### Fiche Etudiant

Onglets:
- Apercu
- Informations parentales
- Classe & parcours
- Notes
- Absences
- Incidents
- Demandes historiques

### Fiche Classe

Onglets:
- Apercu
- Liste etudiants
- Capacite
- Affectations enseignants

### Fiche Demande

Onglets:
- Detail
- Historique
- Decision directeur

---

## 7. Differences Ecole / Universite

### Version Ecole

Menus differents:
- Centrage niveaux et classes classiques.

Pages differentes:
- Priorite numero d’appel, cycle scolaire.

Formulaires differents:
- Pas de departement/specialite/cycle universitaire.

Tableaux differents:
- Colonnes niveau/cycle.

Workflows differents:
- Changement de classe majoritaire.

### Version Universite

Menus differents:
- Ajout dimensions departement/specialite/cycle.

Pages differentes:
- Gestion des parcours universitaires.

Formulaires differents:
- Champs structure universitaire obligatoires.

Tableaux differents:
- Colonnes specialite et niveau de cycle.

Workflows differents:
- Changement de specialite frequent.

---

## 8. Menu Profil Utilisateur

Topbar profil:
- Mon Profil
- Modifier le Profil
- Parametres
- Notifications
- Deconnexion

Regles:
- Modifiable: nom complet, avatar.
- Non modifiable: numero de telephone.

---

## 9. Page Parametres

Sections:
- Apparence (clair/sombre)
- Langue (francais/arabe/anglais)
- Notifications (demandes, dossiers)
- Securite
- Changement mot de passe

---

## 10. UX & Product Design

Actions frequentes:
- Saisie etudiant.
- Mise a jour parent.
- Creation demandes.

Raccourcis:
- Nouveau dossier etudiant.
- Recherche universelle dossier.

Actions rapides:
- Ajouter etudiant
- Ajouter parent
- Creer demande

Bonnes pratiques:
- Eviter perte de saisie (autosave).
- Afficher completude du dossier.
- Prevent erreurs via validations en temps reel.

Etats:
- Vide: explication + CTA.
- Erreur: ligne bloquante clairement identifiee.
- Chargement: skeleton formulaire/table.

---

## 11. Design System

- Sidebar: orientee flux de saisie.
- Topbar: recherche prioritaire.
- Cartes stats: productivite et backlog.
- Tableaux: edition rapide inline sur champs non critiques.
- Formulaires: multi-sections, conditionnels.
- Modales: confirmation des changements sensibles.
- Drawers: consultation rapide sans navigation lourde.
- Navigation mobile: 3 actions principales visibles.
- Responsive: formulaires en colonne unique sur mobile.

References:
- Notion
- Google Classroom
- Moodle

---

## 12. Recommandations UI Modernes

- Interface ultra-pratique orientee saisie rapide.
- Focus sur reduction des erreurs administratives.
- Afficher les dependances de champs de facon pedagogique.
- Prioriser performances sur formulaires longs.
- Offrir une experience mobile robuste pour bureau d’accueil.
