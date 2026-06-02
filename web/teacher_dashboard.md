# Teacher Dashboard UX/UI Specification

## 1. Presentation du role

L’Enseignant gere l’evaluation academique de ses classes affectees.

Objectif principal:
- Saisir les notes de controle et examen.
- Suivre la progression des classes.
- Consulter l’historique eleves/etudiants.

Responsabilites:
- Fiabilite des notes.
- Respect des periodes academiques.
- Communication pedagogique indirecte via systeme.

Taches quotidiennes:
- Recherche etudiant.
- Saisie test 1/2/3 et examen.
- Consultation progression de couverture des notes.

---

## 2. Architecture de Navigation

### Sidebar Desktop

- Dashboard
- Mes Classes
- Cahier de Notes
- Progression Evaluations
- Etudiants
- Bulletins (lecture)
- Notifications
- Parametres
- Profil
- Deconnexion

Justification:
- Navigation centree sur le flux enseignant: classe -> eleve -> notes -> suivi.

### Navigation Mobile

Bottom Navigation Bar:
- Home
- Classes
- Notes
- Plus

Drawer Menu:
- Progression
- Etudiants
- Bulletins
- Parametres

Menu Profil:
- Mon Profil
- Modifier le Profil
- Parametres
- Notifications
- Deconnexion

Fonctions visibles immediatement:
- Saisie notes
- Recherche etudiant
- Progression par classe

---

## 3. Dashboard Principal (Home)

Composants:
- Cartes KPI
Objectif: classes affectees, etudiants suivis, notes saisies aujourd’hui, couverture evaluation.
Source: teaching assignments + grades.
Type: stat cards.

- Bloc Classes a faible couverture
Objectif: prioriser saisie manquante.
Source: teacher-class-progress-cards.
Type: priority list.

- Raccourci Saisie Rapide
Objectif: aller directement au gradebook classe/matiere/periode.
Type: action panel.

- Activite recente
Objectif: tracer dernieres notes saisies/modifiees.
Type: timeline.

- Calendrier pedagogique
Objectif: visualiser periodes actives.
Type: compact calendar.

---

## 4. Pages de Liste

### Liste Mes Classes

Recherche:
- Nom classe

Filtres:
- Annee academique
- Matiere
- Periode

Tri:
- Nom classe
- Couverture

Colonnes:
- Classe
- Matiere
- Annee
- Periode active
- Etudiants
- Couverture notes

Actions:
- Ouvrir gradebook
- Voir progression

### Liste Etudiants (enseignant)

Recherche:
- Nom
- Numero appel
- Numero inscription

Filtres:
- Classe
- Matiere
- Annee

Tri:
- Nom
- Derniere mise a jour notes

Colonnes:
- Nom
- Classe
- Numero inscription
- Numero appel
- Moyenne matiere
- Statut evaluation

Actions:
- Voir detail
- Ouvrir saisie notes

### Liste Cahier de Notes

Recherche:
- Etudiant

Filtres:
- Classe
- Matiere
- Periode
- Type note (test/exam)

Tri:
- Date creation
- Valeur

Colonnes:
- Etudiant
- Classe
- Matiere
- Periode
- Type
- Numero test
- Note
- Date

Actions:
- Ajouter
- Modifier
- Voir bulletin etudiant

Etats vides/chargement/erreur:
- Clairs et orientes action (selectionner classe/matiere/periode).

---

## 5. Formulaires

### Formulaire Saisie Notes Batch

Section 1: Contexte
- Classe
- Matiere
- Annee academique
- Periode

Section 2: Notes
- Test 1
- Test 2
- Test 3
- Examen

Section 3: Verification
- Resume moyenne provisoire
- Apercu statut (VALID/RATTRAPAGE/AJOURNEE)

Validations:
- Maximum 3 tests.
- Cohérence affectation enseignant.
- Periode obligatoire.

Messages d’erreur:
- Explicites: matiere non affectee, periode manquante, limite tests atteinte.

Comportement UX:
- Saisie clavier optimisee.
- Navigation verticale rapide.
- Confirmation apres sauvegarde.

### Formulaire Saisie Unitaire

Sections:
- Etudiant
- Type note
- Valeur
- Test number (si test)

Validations:
- Type exam sans test_number.
- Contrôle bornes note.

---

## 6. Pages Details

### Fiche Etudiant (vue enseignant)

Onglets:
- Apercu
- Notes matiere
- Evolution
- Bulletin par periode

### Detail Gradebook Classe

Onglets:
- Grille notes
- Synthese classe
- Alertes etudiants en difficulte

---

## 7. Differences Ecole / Universite

### Version Ecole

Menus differents:
- Mes classes et matieres scolaires.

Pages differentes:
- Focus test/exam par matiere et niveau scolaire.

Formulaires differents:
- Moins de dimensions structurelles.

Tableaux differents:
- Numero appel tres visible.

Workflows differents:
- Saisie par classe et matiere standard.

### Version Universite

Menus differents:
- Modules et matieres structurees.

Pages differentes:
- Gradebook avec specialite/cycle/niveau.

Formulaires differents:
- Structured subject et contexte universitaire.

Tableaux differents:
- Numero inscription prioritaire.

Workflows differents:
- Saisie alignee sur organisation modulaire.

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
- Notifications (nouveaux devoirs, periodes, annonces)
- Securite
- Changement mot de passe

---

## 10. UX & Product Design

Actions frequentes:
- Ouvrir gradebook.
- Saisir notes.
- Suivre couverture.

Raccourcis utiles:
- Derniere classe ouverte.
- Copier grille periode precedente.

Actions rapides:
- Ajouter note
- Ouvrir bulletin
- Voir etudiants a risque

Bonnes pratiques UX:
- Eviter doubles saisies.
- Mettre en avant erreurs ligne par ligne.
- Confirmer le calcul final.

Etats:
- Vide: classe non selectionnee.
- Erreur: details de validation.
- Chargement: skeleton grille.

---

## 11. Design System

- Sidebar: structure minimaliste orientee notes.
- Topbar: recherche etudiant instantanee.
- Cartes stats: progression et retards.
- Tableaux: editable grid performante.
- Formulaires: mode batch + mode unitaire.
- Modales: confirmation ecrasement note existante.
- Drawers: detail etudiant sans quitter gradebook.
- Navigation mobile: saisie tactile optimisee.
- Responsive: tableau compact + scroll horizontal intelligent.

References:
- Google Classroom
- Canvas LMS
- Linear

---

## 12. Recommandations UI Modernes

- Prioriser fluidite de saisie et fiabilite.
- Concevoir une experience gradebook tres rapide.
- Afficher toujours le contexte (classe, matiere, periode).
- Integrer signaux visuels de progression.
- Mobile orientee consultation rapide + correction ponctuelle.
