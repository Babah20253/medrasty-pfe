# Workflow de Connexion par Role - Medrasty

## Objectif

Cette page definit le workflow complet de connexion depuis la Home jusqu’a la redirection vers le bon dashboard selon le role utilisateur.

Contexte:
- La Home contient un bouton `Connexion`.
- L’authentification se fait via `POST /api/accounts/login/`.
- La reponse login inclut au minimum: `access`, `refresh`, `role`, `school_id`.

Roles supportes:
- superadmin
- director
- secretary
- teacher
- supervisor
- parent

---

## 1. Parcours global utilisateur

### Etape 1 - Home

Composants:
- Hero principal
- Bouton primaire `Connexion`
- Lien secondaire `Mot de passe oublie` (optionnel visible ici ou sur login)

Action:
- Clic sur `Connexion` -> navigation vers ecran Login.

### Etape 2 - Login

Champs:
- Numero de telephone
- Mot de passe

Boutons:
- `Se connecter`
- `Mot de passe oublie ?`

Validation front:
- Telephone obligatoire
- Mot de passe obligatoire
- Desactiver bouton pendant soumission

Appel API:
- Endpoint: `POST /api/accounts/login/`
- Payload:
  - `phone`
  - `password`

### Etape 3 - Reponse login

Si succes:
- Recuperer `access`
- Recuperer `refresh`
- Recuperer `role`
- Recuperer `school_id`
- Enregistrer session locale securisee
- Rediriger selon mapping role -> dashboard

Si echec:
- Afficher message d’erreur clair
- Garder les champs (sauf mot de passe selon choix UX)
- Autoriser nouvelle tentative

---

## 2. Mapping de redirection par role

Regle principale:
- La redirection est basee uniquement sur `role` renvoye par l’API login.

Routing recommande:
- `superadmin` -> `/superadmin/dashboard`
- `director` -> `/director/dashboard`
- `secretary` -> `/secretary/dashboard`
- `teacher` -> `/teacher/dashboard`
- `supervisor` -> `/supervisor/dashboard`
- `parent` -> `/parent/dashboard`

Fallback securise:
- Role inconnu -> logout immediat + redirection `/login` + message `Role non reconnu`.

---

## 3. Workflow detaille par role

### A. SuperAdmin

But utilisateur:
- Administrer l’ensemble des institutions.

Post-login:
1. Redirection `/superadmin/dashboard`.
2. Charger KPIs globaux et statistiques systeme.
3. Afficher actions rapides: creer institution, exporter stats.

### B. Director

But utilisateur:
- Piloter son etablissement et valider les demandes.

Post-login:
1. Redirection `/director/dashboard`.
2. Charger demandes en attente (classe/specialite).
3. Afficher KPIs locaux: etudiants, classes, incidents, progression notes.

### C. Secretary

But utilisateur:
- Gerer dossiers etudiants et operations administratives.

Post-login:
1. Redirection `/secretary/dashboard`.
2. Charger liste taches du jour (dossiers incomplets, demandes a soumettre).
3. Mettre en avant action `Ajouter etudiant`.

### D. Teacher

But utilisateur:
- Saisir et suivre les notes des classes assignees.

Post-login:
1. Redirection `/teacher/dashboard`.
2. Charger classes/matieres assignees.
3. Mettre en avant `Saisie batch` et progression couverture notes.

### E. Supervisor

But utilisateur:
- Suivre absences/incidents et publier annonces.

Post-login:
1. Redirection `/supervisor/dashboard`.
2. Charger absences/incidents recents.
3. Mettre en avant `Nouvelle annonce` avec preview destinataires.

### F. Parent

But utilisateur:
- Suivre la scolarite de ses enfants.

Post-login:
1. Redirection `/parent/dashboard`.
2. Charger profil enfant actif et notifications non lues.
3. Mettre en avant dernier bulletin et dernieres alertes.

---

## 4. Cas particuliers et erreurs

### 4.1 Identifiants invalides

Comportement:
- Message: `Numero ou mot de passe incorrect.`
- Ne pas rediriger.
- Reactiver bouton login.

### 4.2 Compte inactif

Comportement:
- Message: `Votre compte est desactive. Contactez l'administration.`
- Ne pas creer de session.

### 4.3 Erreur reseau / timeout

Comportement:
- Message: `Connexion impossible. Verifiez internet puis reessayez.`
- Bouton `Reessayer`.

### 4.4 Token invalide apres login (cas rare)

Comportement:
- Vider session locale.
- Rediriger `/login`.
- Message: `Session invalide, reconnectez-vous.`

### 4.5 Role absent dans la reponse

Comportement:
- Bloquer navigation.
- Logger erreur technique.
- Afficher message utilisateur: `Erreur de profil. Contactez le support.`

---

## 5. Session et securite

Donnees minimales session:
- access token
- refresh token
- role
- school_id (nullable pour superadmin)

Regles:
- Ajouter `Authorization: Bearer <access>` sur appels proteges.
- Si 401 et refresh valide: regenerer access automatiquement.
- Si refresh echoue: logout + retour login.

Logout:
- Vider toutes donnees session.
- Rediriger vers `/login`.

---

## 6. Garde de routes (Route Guards)

Objectif:
- Empêcher l’acces a un dashboard d’un autre role.

Regle:
- A chaque navigation protegee:
  1. Verifier session active.
  2. Verifier role autorise pour la route.
  3. Sinon rediriger vers dashboard correspondant au role reel.

Exemple:
- Un `teacher` tente `/director/dashboard`.
- Resultat: redirection auto vers `/teacher/dashboard`.

---

## 7. UX recommandee pour la page Login

Composants UX:
- Carte centrale concise
- Label clair sur format telephone
- Bouton principal large
- Etat loading visible
- Erreurs inline sous champs + message global

Micro-interactions:
- Focus auto sur premier champ.
- Enter clavier soumet formulaire.
- Bouton desactive tant que formulaire invalide.

Accessibilite:
- Contraste eleve.
- Taille texte lisible.
- Messages d’erreur compréhensibles.

---

## 8. Workflow Mot de passe oublie

Endpoints:
- `POST /api/accounts/password-reset/request/`
- `POST /api/accounts/password-reset/confirm/`

Parcours:
1. Utilisateur clique `Mot de passe oublie ?`.
2. Saisit telephone.
3. Recoit OTP.
4. Saisit OTP + nouveau mot de passe.
5. Message succes puis retour login.

Erreurs a gerer:
- OTP invalide/expire.
- Telephone inconnu (message neutre securise).
- Nouveau mot de passe trop court.

---

## 9. Sequence simplifiee (pseudo flux)

1. Home -> clic `Connexion`
2. Login -> saisir `phone` + `password`
3. API `POST /api/accounts/login/`
4. Si OK -> stocker tokens + role + school_id
5. Switch sur role:
   - superadmin -> dashboard superadmin
   - director -> dashboard director
   - secretary -> dashboard secretary
   - teacher -> dashboard teacher
   - supervisor -> dashboard supervisor
   - parent -> dashboard parent
6. Si KO -> afficher erreur et rester sur login

---

## 10. Checklist implementation (Frontend)

- Ecran Home avec bouton Connexion.
- Ecran Login connecte a `/api/accounts/login/`.
- Stockage securise tokens + role + school_id.
- Redirection dynamique par role.
- Route guards par role.
- Gestion 401 + refresh token.
- Ecran/flow mot de passe oublie.
- Messages d’erreur homogenes.

---

## 11. Checklist validation (QA)

Tests fonctionnels:
- Connexion valide pour les 6 roles.
- Redirection correcte pour chaque role.
- Blocage route non autorisee.
- Erreurs login affichees correctement.
- Session restauree apres relance app (si persistance active).
- Logout nettoie toutes les donnees session.

Tests UX:
- Temps de connexion percu < 2 sec hors latence reseau.
- Etats loading sans blocage.
- Messages comprehensibles en FR.

---

## 12. Decision produit recommandee

Pour reduire les erreurs de navigation:
- Ne pas demander a l’utilisateur de choisir son role sur la page login.
- Le role doit toujours venir du backend apres authentification.
- Le frontend redirige automatiquement vers le bon dashboard.
