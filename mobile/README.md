<div align="center">

<img src="assets/images/logo.png" alt="Medrasty" width="120">

# Medrasty — Application Mobile

**L'espace parent de Medrasty, dans la poche.**
Suivi des notes, absences et annonces de ses enfants, à l'école comme à l'université.

![Flutter](https://img.shields.io/badge/Flutter-3-02569B?logo=flutter&logoColor=white)
![Dart](https://img.shields.io/badge/Dart-3-0175C2?logo=dart&logoColor=white)
![Plateformes](https://img.shields.io/badge/plateformes-Android%20%7C%20iOS-3DDC84?logo=android&logoColor=white)

</div>

---

## À propos

Medrasty est une plateforme de gestion scolaire et universitaire. Cette application est destinée aux **parents** : elle se connecte à la même API que le site web.

| Dépôt | Contenu |
|---|---|
| [systeme-medrasty-backend](https://github.com/Babah20253/systeme-medrasty-backend) | API REST Django, base de données, Docker |
| [systeme-medrasty-front-end](https://github.com/Babah20253/systeme-medrasty-front-end) | Site web |
| **systeme-medrasty-mobile** (ici) | Application mobile parents |

## Captures d'écran

<p align="center">
  <img src="docs/screenshots/connexion.png" alt="Connexion" width="22%">
  <img src="docs/screenshots/accueil.png" alt="Accueil" width="22%">
  <img src="docs/screenshots/notes.png" alt="Notes" width="22%">
  <img src="docs/screenshots/absences.png" alt="Absences" width="22%">
</p>

## Fonctionnalités

**Authentification**
- Connexion par numéro de téléphone
- Mot de passe oublié avec **code OTP reçu par SMS**
- Jetons stockés de façon chiffrée (`flutter_secure_storage`)

**Espace parent — école**
- Tableau de bord de chaque enfant
- Notes, moyennes et bulletins
- Absences et retards
- Annonces de l'établissement
- Réclamations et messagerie

**Espace parent — université**
- Tableau de bord adapté (semestres, modules)

**Expérience**
- Thème clair / sombre

## Démarrage

Prérequis : [Flutter](https://docs.flutter.dev/get-started/install) 3.x et l'API ([systeme-medrasty-backend](https://github.com/Babah20253/systeme-medrasty-backend)) lancée sur le port 8000.

```bash
git clone https://github.com/Babah20253/systeme-medrasty-mobile.git
cd systeme-medrasty-mobile
flutter pub get
flutter run
```

**Téléphone Android branché en USB** : l'application appelle `http://localhost:8000`. Pour rediriger ce port vers le PC :

```bash
adb reverse tcp:8000 tcp:8000
```

L'adresse de l'API se trouve dans `lib/services/api_service.dart`.

## Structure du projet

```
lib/
├── main.dart
├── router/        # navigation (go_router)
├── services/      # appels à l'API
├── providers/     # état : authentification, langue, thème, données parent
├── models/
├── screens/
│   ├── auth/      # connexion, OTP, réinitialisation du mot de passe
│   └── parent/    # école et université
├── theme/         # couleurs, typographie, espacements
└── widgets/
```

## Auteur

**Babah** — Projet de fin d'études (PFE).
