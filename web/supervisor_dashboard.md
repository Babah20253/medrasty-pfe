# Supervisor Dashboard UX/UI Specification

## 1. Presentation du role

Le Superviseur gere la vie scolaire: absences, incidents, annonces.

Objectif principal:
- Assurer suivi comportemental et assiduite.
- Informer les familles via annonces ciblees.
- Produire un suivi preventif de discipline.

Responsabilites:
- Saisie d’evenements terrain fiable.
- Communication institutionnelle vers parents/etudiants.
- Escalade des cas critiques.

Taches quotidiennes:
- Enregistrer absences et justificatifs.
- Declarer incidents avec niveau de gravite.
- Diffuser annonces ciblees selon classes ou specialites.

---

## 2. Architecture de Navigation

### Sidebar Desktop

- Dashboard
- Absences
- Incidents
- Annonces
- Boite de Reception (retours, confirmations)
- Etudiants
- Classes
- Statistiques Vie Scolaire
- Parametres
- Profil
- Deconnexion

Justification:
- Flux centralise sur surveillance, communication, reaction.

### Navigation Mobile

Bottom Navigation Bar:
- Home
- Absences
- Annonces
- Plus

Drawer Menu:
- Incidents
- Etudiants
- Statistiques
- Parametres

Menu Profil:
- Mon Profil
- Modifier le Profil
- Parametres
- Notifications
- Deconnexion

Fonctions immediates:
- Nouvelle absence
- Nouvel incident
- Nouvelle annonce

---

## 3. Dashboard Principal (Home)

Composants:
- Cartes KPI
Objectif: absences jour, incidents semaine, annonces envoyees, non lues.
Source: absences/incidents/announcements/deliveries.
Type: stat cards.

- Incidents severes recents
Objectif: prioriser interventions.
Source: incidents severity HIGH.
Type: alert feed.

- Taux d’absenteisme par classe
Objectif: prevention.
Source: absences agreges.
Type: bar chart.

- Performance annonces
Objectif: lecture par audience.
Source: recipient_count, is_read.
Type: funnel cards.

- Actions rapides
Type: quick actions creation absence/incident/annonce.

---

## 4. Pages de Liste

### Liste Absences

Recherche:
- Etudiant
- Numero inscription/numero appel

Filtres:
- Date
- Classe
- Justifiee/non justifiee

Tri:
- Date
- Classe

Colonnes:
- Etudiant
- Classe
- Date
- Justifiee
- Justificatif
- Enregistre par

Actions:
- Voir
- Modifier justification
- Ajouter justificatif

### Liste Incidents

Recherche:
- Etudiant
- Titre incident

Filtres:
- Gravite
- Date
- Classe

Tri:
- Date
- Gravite

Colonnes:
- Etudiant
- Titre
- Gravite
- Date
- Enregistre par

Actions:
- Voir
- Modifier
- Escalader

### Liste Annonces

Recherche:
- Titre
- Message

Filtres:
- Audience
- Date envoi

Tri:
- Date creation
- Portee (recipient_count)

Colonnes:
- Titre
- Audience
- Destinataires
- Pieces jointes
- Date envoi

Actions:
- Voir
- Dupliquer
- Preview destinataires

Pagination:
- 20/50/100.

Etats:
- Vide, chargement, erreur avec CTA direct.

---

## 5. Formulaires

### Formulaire Absence

Section 1: Etudiant
- Selection etudiant

Section 2: Evenement
- Date
- Justifiee

Section 3: Piece justificative
- Upload document (optionnel)

Validations:
- Cohérence ecole utilisateur/etudiant.

### Formulaire Incident

Section 1: Etudiant
- Selection etudiant

Section 2: Incident
- Titre
- Description
- Gravite (LOW/MEDIUM/HIGH)
- Date

Validations:
- Champs obligatoires non vides.

### Formulaire Annonce

Section 1: Contenu
- Titre
- Message
- Audience (PARENTS/STUDENTS/BOTH)

Section 2: Ciblage
Version Ecole:
- Cycle scolaire
- Niveau
- Classe
- Etudiant (optionnel)

Version Universite:
- Departement
- Specialite
- Cycle
- Niveau de cycle
- Classe
- Etudiant (optionnel)

Section 3: Medias
- Images (formats image)
- Documents (PDF)

Validation UX:
- Bouton Preview destinataires obligatoire avant envoyer.
- Bloquer envoi si recipient_count = 0.

---

## 6. Pages Details

### Fiche Absence

Onglets:
- Apercu
- Justificatifs
- Historique modifications

### Fiche Incident

Onglets:
- Apercu
- Gravite & actions
- Historique suivi

### Fiche Annonce

Onglets:
- Contenu
- Destinataires
- Lectures (is_read)
- Pieces jointes

---

## 7. Differences Ecole / Universite

### Version Ecole

Menus differents:
- Filtres cycles/niveaux scolaires.

Pages differentes:
- Ciblage annonce par niveau/classe.

Formulaires differents:
- Pas de departement/specialite.

Tableaux differents:
- Numero appel privilegie.

Workflows differents:
- Communications centrees parents de classes scolaires.

### Version Universite

Menus differents:
- Filtres departement/specialite/cycle.

Pages differentes:
- Ciblage multi-dimensionnel universitaire.

Formulaires differents:
- Champs universitaires pour ciblage annonces.

Tableaux differents:
- Numero inscription privilegie.

Workflows differents:
- Communication segmentee par specialites et cycles.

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
- Notifications (incidents critiques, confirmations lecture)
- Securite
- Changement mot de passe

---

## 10. UX & Product Design

Actions frequentes:
- Saisie absence.
- Saisie incident.
- Publication annonce.

Raccourcis utiles:
- Nouvelle absence rapide depuis fiche classe.
- Duplication annonce precedente.

Actions rapides:
- Incident critique
- Annonce urgente
- Filtrer absences non justifiees

Bonnes pratiques UX:
- Reduire clics pour saisie terrain.
- Indiquer clairement gravite et urgence.
- Verifier cible avant diffusion.

Etats:
- Vide: aucun incident/absence.
- Erreur: upload invalide ou ciblage incoherent.
- Chargement: skeleton listes.

---

## 11. Design System

- Sidebar: orientation operationnelle immediate.
- Topbar: acces rapide recherche et notifications.
- Cartes stats: code couleur discipline/assiduite.
- Tableaux: tags severity et justification.
- Formulaires: mobiles, accessibles en 1 main.
- Modales: confirmation envoi annonce.
- Drawers: preview destinataires.
- Navigation mobile: priorite creation evenement.
- Responsive: lecture claire en environnement terrain.

References:
- Notion
- Moodle
- Stripe Dashboard

---

## 12. Recommandations UI Modernes

- Experience orientee reactivite.
- Mettre en avant prevention et suivi, pas seulement saisie.
- Interface claire pour usage en mouvement.
- Visualiser impact des annonces (lecture, couverture).
- Eviter surcharge: l’essentiel doit etre actionnable en moins de 2 taps.
