# Parent Dashboard UX/UI Specification

## 1. Presentation du role

Le Parent suit la scolarite de ses enfants via une interface simple et fiable.

Objectif principal:
- Consulter progression academique.
- Recevoir alertes (notes, absences, incidents).
- Lire annonces institutionnelles ciblees.

Responsabilites:
- Suivre les performances.
- Reagir aux notifications importantes.
- Maintenir ses informations de profil.

Taches quotidiennes:
- Ouvrir notifications recues.
- Consulter bulletin ou dernieres notes.
- Lire annonces de l’etablissement.

---

## 2. Architecture de Navigation

### Sidebar Desktop

- Dashboard
- Mes Enfants
- Notes & Bulletins
- Absences
- Incidents
- Annonces
- Notifications
- Parametres
- Profil
- Deconnexion

Justification:
- Parcours d’un parent: enfant -> situation -> action.

### Navigation Mobile

Bottom Navigation Bar:
- Home
- Enfants
- Notifications
- Plus

Drawer Menu:
- Notes/Bulletins
- Absences
- Incidents
- Annonces
- Parametres

Menu Profil:
- Mon Profil
- Modifier le Profil
- Parametres
- Notifications
- Deconnexion

Fonctions immediates:
- Alertes non lues
- Acces enfant actif
- Bulletin latest period

---

## 3. Dashboard Principal (Home)

Composants:
- Carte Enfant Actif
Objectif: point d’entree principal.
Source: my-child-profile.
Type: profile card.

- Resume Academique
Objectif: moyenne generale et statut (VALID/RATTRAPAGE/AJOURNEE).
Source: report card endpoints.
Type: analytics card.

- Notifications recentes
Objectif: traiter urgent (absence/incident).
Source: event-notifications.
Type: priority list.

- Annonces recentes
Objectif: information institutionnelle.
Source: inbox deliveries.
Type: feed.

- Actions rapides
Type: changer enfant, voir bulletin, marquer tout lu.

---

## 4. Pages de Liste

### Liste Mes Enfants

Recherche:
- Nom enfant

Filtres:
- Type (ecole/universite)
- Classe

Tri:
- Nom

Colonnes:
- Nom
- Type
- Classe
- Numero inscription
- Numero appel

Actions:
- Ouvrir profil enfant
- Voir bulletin

### Liste Notifications

Recherche:
- Titre/message

Filtres:
- Categorie (grade/absence/incident/admin)
- Lu/non lu

Tri:
- Plus recentes

Colonnes:
- Date
- Categorie
- Titre
- Enfant concerne
- Statut lecture

Actions:
- Marquer lu
- Ouvrir detail
- Marquer tout lu

### Liste Annonces

Recherche:
- Titre/message

Filtres:
- Lu/non lu
- Date

Tri:
- Date envoi

Colonnes:
- Titre
- Date
- Pieces jointes
- Statut lecture

Actions:
- Ouvrir
- Telecharger piece jointe
- Marquer lu

Etats:
- Vide: aucun message.
- Chargement: skeleton cards.
- Erreur: retry explicite.

---

## 5. Formulaires

Le role Parent est principalement en lecture.

### Formulaire Modifier Profil

Section 1: Informations personnelles
- Nom complet
- Avatar

Section 2: Preferences
- Langue
- Notifications

Validations:
- Format image avatar.

Messages d’erreur:
- Upload impossible.
- Taille/format non supporte.

Comportement UX:
- Apercu avatar avant sauvegarde.
- Sauvegarde immediate avec toast.

### Formulaire Changement mot de passe

Sections:
- Mot de passe actuel
- Nouveau mot de passe
- Confirmation

Validations:
- Force mot de passe.
- Confirmation identique.

---

## 6. Pages Details

### Fiche Enfant

Onglets:
- Apercu
- Notes
- Bulletins
- Absences
- Incidents
- Historique notifications

### Detail Bulletin

Onglets:
- Resume general
- Details par matiere/module
- Statut final

### Detail Notification

Onglets:
- Message
- Contexte enfant
- Date/etat lecture

---

## 7. Differences Ecole / Universite

### Version Ecole

Menus differents:
- Focus classe, numero appel, cycle scolaire.

Pages differentes:
- Bulletin structure classique par matieres.

Formulaires differents:
- Aucun champ universitaire.

Tableaux differents:
- Colonnes cycle/niveau scolaires.

Workflows differents:
- Suivi assiduite et progression classe.

### Version Universite

Menus differents:
- Focus specialite, cycle, niveau de cycle.

Pages differentes:
- Bulletin module + matieres structurees.

Formulaires differents:
- Aucun formulaire structurel, mais affichage enrichi universitaire.

Tableaux differents:
- Numero inscription, specialite, departement.

Workflows differents:
- Suivi progression par modules/periodes.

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
- Notifications (push des evenements importants)
- Securite
- Changement mot de passe

---

## 10. UX & Product Design

Actions frequentes:
- Lire alertes.
- Verifier bulletin.
- Basculer entre enfants.

Raccourcis utiles:
- Carte enfant actif persistante.
- Acces direct notifications non lues.

Actions rapides:
- Voir bulletin recent.
- Marquer tout lu.
- Ouvrir dernier incident/absence.

Bonnes pratiques UX:
- Interface claire et rassurante.
- Prioriser comprehension sur densite info.
- Terminologie non technique.

Etats:
- Vide: pas d’alertes recentes.
- Erreur: reconnecter/reessayer.
- Chargement: cartes skeleton.

---

## 11. Design System

- Sidebar: tres simple, centrage famille.
- Topbar: notifications et profil mis en avant.
- Cartes stats: progression lisible sans jargon.
- Tableaux: lignes courtes, textes clairs.
- Formulaires: minimaux.
- Modales: explications pedagogiques.
- Drawers: detail rapide notification.
- Navigation mobile: ultra-prioritaire sur alertes.
- Responsive: lecture confortable sur petit ecran.

References:
- Google Classroom
- Notion
- Canvas LMS

---

## 12. Recommandations UI Modernes

- Design humain, comprehensible, orientee confiance.
- Mettre l’accent sur priorites familiales: alertes et resultats.
- Navigation sans friction entre plusieurs enfants.
- Mobile-first pour usage quotidien.
- Accessibilite forte (typographie lisible, contrastes robustes).
