<div align="center">

<img src="MEDRASTY_LOGO-claire.png" alt="Medrasty" width="260">

# Medrasty — Application Web

**Plateforme de gestion scolaire et universitaire**
Site vitrine et tableaux de bord pour les six rôles de l'établissement.

![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)
![i18n](https://img.shields.io/badge/langues-FR%20%7C%20EN%20%7C%20AR-orange)

[Aperçu](#aperçu) · [Fonctionnalités](#fonctionnalités) · [Démarrage](#démarrage-rapide) · [Structure](#structure-du-projet)

</div>

---

## À propos

Medrasty centralise la vie d'un établissement — **école** ou **université** — dans une seule plateforme : inscriptions, classes, notes, bulletins, absences, messagerie et réclamations.

Ce dépôt contient la **partie web**, en deux applications :

| Application | Technologie | Port | Rôle |
|---|---|---|---|
| `landing/` | Next.js 14 + TypeScript + Tailwind | 3000 | Site vitrine, connexion, mot de passe oublié (OTP par SMS) |
| `front-my-app/` | React 19 | 3001 | Tableaux de bord de chaque rôle |

Les autres parties du projet :

| Dépôt | Contenu |
|---|---|
| [systeme-medrasty-backend](https://github.com/Babah20253/systeme-medrasty-backend) | API REST Django, base de données, Docker |
| **systeme-medrasty-front-end** (ici) | Site web |
| [systeme-medrasty-mobile](https://github.com/Babah20253/systeme-medrasty-mobile) | Application mobile parents (Flutter) |

## Aperçu

<p align="center">
  <img src="docs/screenshots/landing.png" alt="Page d'accueil" width="90%">
</p>

| Connexion | Tableau de bord super-admin |
|---|---|
| ![Connexion](docs/screenshots/connexion.png) | ![Super-admin](docs/screenshots/dashboard-superadmin.png) |

| Secrétaire — élèves | Enseignant — saisie des notes |
|---|---|
| ![Secrétaire](docs/screenshots/secretaire-eleves.png) | ![Enseignant](docs/screenshots/enseignant-notes.png) |

| Parent — suivi | Mode sombre et arabe |
|---|---|
| ![Parent](docs/screenshots/parent.png) | ![Mode sombre](docs/screenshots/mode-sombre-arabe.png) |

## Fonctionnalités

| Rôle | Tableau de bord |
|---|---|
| **Super-administrateur** | Établissements, structure académique (cycles, niveaux, départements, spécialités, matières, modules), statistiques, journal d'activité |
| **Directeur** | Secrétaires, validation des demandes, statistiques, annonces |
| **Secrétaire** | Élèves, classes, enseignants, affectations, inscriptions en ligne, réclamations, messagerie |
| **Enseignant** | Classes, carnet de notes, bulletins, messagerie |
| **Surveillant** | Absences, incidents, annonces ciblées |
| **Parent** | Enfants, notes, absences, annonces, réclamations, messages |

**Expérience utilisateur**
- Trois langues : **français, anglais et arabe** (mise en page de droite à gauche)
- Thème **clair / sombre**
- Interface **responsive**, avec navigation adaptée au mobile
- Session JWT avec renouvellement automatique du jeton

## Démarrage rapide

L'API ([systeme-medrasty-backend](https://github.com/Babah20253/systeme-medrasty-backend)) doit tourner sur `http://localhost:8000`.

### Avec Docker

```bash
git clone https://github.com/Babah20253/systeme-medrasty-front-end.git
cd systeme-medrasty-front-end
docker compose up -d --build
```

- Site vitrine : **http://localhost:3000**
- Tableaux de bord : **http://localhost:3001**

Pour une autre adresse d'API : `API_URL=https://api.exemple.com docker compose up -d --build`.

### En local (développement)

Prérequis : Node.js 20 ou plus.

```bash
npm install
npm run install:all
npm run dev          # lance la landing (3000) et les tableaux de bord (3001)
```

| Variable | Fichier | Défaut |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `landing/.env.local` | `http://localhost:8000` |
| `REACT_APP_API_URL` | `front-my-app/.env` | `http://localhost:8000` |
| `REACT_APP_LANDING_URL` | `front-my-app/.env` | `http://localhost:3000` |

## Structure du projet

```
.
├── landing/                 # Next.js : site vitrine et authentification
│   └── src/app/             #   connexion, verification-otp, mot-de-passe-oublie, ...
├── front-my-app/            # React : tableaux de bord
│   └── src/
│       ├── pages/           #   une page par écran, rangées par rôle
│       ├── layouts/         #   gabarit de chaque rôle (barre latérale, en-tête)
│       ├── context/         #   état global par rôle
│       ├── i18n/            #   traductions fr / en / ar
│       └── utils/api.js     #   client HTTP (JWT, renouvellement, erreurs)
├── docs/
│   ├── API-LIAISON.md       # contrat entre le front et l'API
│   └── screenshots/
└── docker-compose.yml
```

## Auteur

**Babah** — Projet de fin d'études (PFE).
