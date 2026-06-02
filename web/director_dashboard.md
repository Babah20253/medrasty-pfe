# Director Dashboard UX/UI Specification

## 1. Presentation du role

Le Directeur est le pilote operationnel de son etablissement.

Objectif principal:
- Garantir la bonne execution academique et administrative.
- Arbitrer les demandes de changement (classe/specialite).
- Superviser staff, classes, etudiants, resultats.

Responsabilites:
- Gouvernance locale de l’etablissement.
- Validation des demandes critiques.
- Controle qualite pedagogique.

Taches quotidiennes:
- Suivi des indicateurs de performance.
- Validation/rejet des demandes de changement.
- Verification de l’avancement des notes et incidents.

---

## 2. Architecture de Navigation

### Sidebar Desktop

- Dashboard
- Utilisateurs
  - Secretaires
  - Enseignants
  - Superviseurs
  - Parents
- Etudiants
- Classes
- Affectations Pedagogiques
- Demandes
  - Changement de Classe
  - Changement de Specialite
- Notes & Bulletins
- Absences & Incidents
- Annonces (lecture/suivi)
- Parametres
- Profil
- Deconnexion

Justification:
- Cette arborescence suit les decisions majeures du Directeur: equipe, structure, validation, performance.

### Navigation Mobile

Bottom Navigation Bar:
- Home
- Etudiants
- Demandes
- Plus

Drawer Menu:
- Utilisateurs
- Classes
- Notes
- Absences/Incidents
- Parametres



Visibilite immediate:
- Demandes en attente
- Indicateurs notes/absences
- Actions de validation

---

## 3. Dashboard Principal (Home)

Composants:
- Cartes KPI
Objectif: effectifs, classes, utilisateurs actifs, demandes en attente.
Source: etudiants/classes/utilisateurs/requests.
Type: stat cards.

- Bloc Validation Prioritaire
Objectif: traiter demandes PENDING.
Source: class-change-requests, specialty-change-requests.
Type: queue list.

- Progression saisie des notes
Objectif: couverture par classe/matiere/periode.
Source: gradebook progress.
Type: progress chart.

- Absences et incidents recents
Objectif: detection signaux faibles.
Source: absences/incidents.
Type: timeline + severity chips.

- Activites recentes equipe
Objectif: pilotage execution.
Source: creations/modifications recentes.
Type: activity feed.

- Actions rapides
Objectif: fluidifier operations.
Type: quick actions (nouvel etudiant, nouvelle classe, affectation, validation).

---

## 4. Pages de Liste

### Liste Utilisateurs

Recherche:
- Nom
- Telephone

Filtres:
- Role
- Statut actif

Tri:
- Date creation
- Role

Colonnes:
- Nom complet
- Role
- Telephone
- Statut
- Date creation

Pagination:
- 20/50/100.

Actions:
- Voir
- Desactiver
- Supprimer (selon regles)

Etats:
- Vide: aucun utilisateur correspondant.
- Chargement: skeleton table.
- Erreur: banniere + retry.

### Liste Etudiants

Recherche:
- Nom
- Numero inscription
- Numero appel

Filtres:
- Classe
- Type etudiant
- Statut
- Annee academique

Tri:
- Nom
- Classe
- Date creation

Colonnes:
- Nom
- Numero inscription
- Numero appel
- Classe
- Type
- Statut

Actions:
- Voir
- Modifier
- Desactiver

### Liste Demandes

Recherche:
- Nom etudiant

Filtres:
- Type demande
- Statut (PENDING/APPROVED/REJECTED)
- Date

Tri:
- Plus recentes
- Statut

Colonnes:
- Etudiant
- Type
- De
- Vers
- Motif
- Statut
- Date creation

Actions:
- Voir
- Approuver
- Rejeter

### Liste Classes

Recherche:
- Nom classe

Filtres:
- Cycle/Niveau ou Departement/Specialite/CycleLevel
- Annee academique
- Statut

Tri:
- Nom
- Capacite

Colonnes:
- Nom
- Structure academique
- Capacite
- Effectif
- Statut

Actions:
- Voir
- Modifier
- Desactiver

---

## 5. Formulaires

### Formulaire Classe

Section 1: Infos Generales
- Ecole
- Nom
- Capacite
- Annee academique

Section 2: Structure Academique
Version Ecole:
- Niveau

Version Universite:
- Departement
- Specialite
- Cycle
- Niveau de cycle

Validations:
- Champs conditionnels obligatoires selon type.
- Coherence de rattachement ecole.
- Unicite classe par structure/annee.

### Formulaire Etudiant

Section 1: Identite
- Nom complet
- Genre
- Date naissance

Section 2: Affectation scolaire
- Classe
- Annee academique
- Type etudiant

Section 3: Parent/Tuteur
- Parent existant ou creation parent.

Section 4 (Universite): Donnees universitaires
- Numero inscription
- Departement
- Specialite
- Cycle
- Niveau de cycle

Validations:
- Incompatibilites de rattachement.
- Regles parent exclusives.
- Format numero telephone.

### Formulaire Affectation Enseignant

Sections:
- Enseignant (selection ou creation)
- Classe
- Matiere
- Annee academique
- Champs universite conditionnels

Validations:
- Unicite affectation classe/matiere/annee.

---

## 6. Pages Details

### Fiche Etudiant

Onglets:
- Apercu
- Notes
- Absences
- Incidents
- Bulletins
- Historique changements

### Fiche Classe

Onglets:
- Apercu
- Liste etudiants
- Enseignants affectes
- Progression notes
- Statistiques absences/incidents

### Fiche Demande

Onglets:
- Details demande
- Historique decision
- Impact et recommandations

---

## 7. Differences Ecole / Universite

### Version Ecole

Menus differents:
- Focus niveaux et classes scolaires.

Pages differentes:
- Suivi par cycle scolaire (primaire/college/lycee).

Formulaires differents:
- Classe: niveau obligatoire, pas de specialite.

Tableaux differents:
- Colonnes cycle/niveau, numero appel prioritaire.

Workflows differents:
- Changement de classe predominant.

### Version Universite

Menus differents:
- Ajout departements, specialites, cycles, modules.

Pages differentes:
- Pilotage structures universitaires et coherence modules.

Formulaires differents:
- Classe et etudiant exigent departement/specialite/cycle/cycle_level.

Tableaux differents:
- Colonnes specialite, niveau de cycle, numero inscription.

Workflows differents:
- Changement de specialite frequent + validation directeur.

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
- Notifications (annonces, demandes, incidents)
- Securite (sessions, appareils)
- Changement mot de passe

---

## 10. UX & Product Design

Actions frequentes:
- Validation demandes.
- Suivi progression notes.
- Arbitrage incidents.

Raccourcis utiles:
- File de validation en un clic.
- Recherche globale etudiant/classe.

Actions rapides:
- Approuver/rejeter.
- Ouvrir fiche etudiant.
- Creer affectation enseignant.

Bonnes pratiques UX:
- Montrer impact avant validation irreversible.
- Proposer alternatives en cas rejet.

Messages confirmation:
- Approve/reject explicite avec resume.

Etats vides/erreur/chargement:
- Standardises avec CTA clairs.

---

## 11. Design System

- Sidebar: sections metier prioritaires.
- Topbar: recherche + notifications + profil.
- Cartes stats: code couleur par criticite.
- Tableaux: colonnes adaptatives selon type institution.
- Formulaires: steps conditionnels.
- Modales: decisions critiques.
- Drawers: validation rapide des demandes.
- Navigation mobile: priorite demandes et alertes.
- Responsive: lecture claire en tablette.

References:
- Linear
- Stripe Dashboard
- Canvas LMS

---

## 12. Recommandations UI Modernes

- Prioriser la prise de decision rapide.
- Mettre en avant alertes et goulots operationnels.
- Unifier composants, differencier contenus Ecole/Universite.
- Optimiser mobile pour validations en deplacement.
- Interface sobre, performante, orientee responsabilite.
