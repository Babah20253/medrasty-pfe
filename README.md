<div align="center">

<img src="web/MEDRASTY_LOGO-claire.png" alt="Medrasty" width="300">

### Plateforme de gestion scolaire et universitaire

Inscriptions, classes, notes, bulletins, absences, messagerie et réclamations,
réunis dans une seule plateforme web et mobile.

![Django](https://img.shields.io/badge/Django-6.0-092E20?logo=django&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Flutter](https://img.shields.io/badge/Flutter-3-02569B?logo=flutter&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

[Aperçu](#aperçu) · [Fonctionnalités](#fonctionnalités) · [Architecture](#architecture) · [Démarrage](#démarrage-rapide) · [Structure](#structure-du-dépôt)

</div>

---

## Aperçu

<p align="center">
  <img src="web/docs/screenshots/landing.png" alt="Page d'accueil de Medrasty" width="90%">
</p>

| Tableau de bord super-admin | Saisie des notes |
|---|---|
| ![Super-admin](web/docs/screenshots/dashboard-superadmin.png) | ![Enseignant](web/docs/screenshots/enseignant-notes.png) |

| Application mobile parent | Mode sombre et arabe |
|---|---|
| <img src="mobile/docs/screenshots/accueil.png" alt="Application mobile" width="45%"> <img src="mobile/docs/screenshots/notes.png" alt="Notes" width="45%"> | ![Mode sombre](web/docs/screenshots/mode-sombre-arabe.png) |

## Fonctionnalités

Medrasty s'adapte aux deux types d'établissements : **école** (primaire, collège, lycée) et **université** (départements, spécialités, licence, master). Six rôles, chacun limité à son périmètre :

| Rôle | Ce qu'il fait |
|---|---|
| **Super-administrateur** | Crée les établissements, définit la structure académique, suit les statistiques globales |
| **Directeur** | Gère son établissement : secrétaires, validation des demandes, statistiques |
| **Secrétaire** | Inscrit les élèves, crée les classes, affecte les enseignants, traite les inscriptions en ligne |
| **Enseignant** | Saisit les notes ; moyennes et bulletins PDF calculés automatiquement |
| **Surveillant** | Enregistre absences et incidents, envoie des annonces ciblées |
| **Parent** | Suit ses enfants sur le web ou sur l'application mobile |

**Et aussi :** connexion par JWT, mot de passe oublié avec **code OTP par SMS**, inscription en ligne par lien public, import Excel, messagerie interne, notifications automatiques, réclamations par ticket, journal d'activité, interface en **français, anglais et arabe**, thème clair et sombre.

## Architecture

```mermaid
flowchart LR
    subgraph Clients
        L[Site vitrine<br/>Next.js :3000]
        D[Tableaux de bord<br/>React :3001]
        M[App mobile<br/>Flutter]
    end
    L & D & M --> N[Nginx :8000<br/>répartiteur de charge]
    N --> B1[Django #1] & B2[Django #2] & B3[Django #3]
    B1 & B2 & B3 --> P[(PostgreSQL)]
    B1 & B2 & B3 -.SMS OTP.-> S[API Chinguisoft]
```

L'API est **sans état** et tourne en plusieurs copies derrière Nginx. Si une copie tombe, les autres prennent le relais sans interruption de service.

## Démarrage rapide

Prérequis : [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/Babah20253/medrasty-pfe.git
cd medrasty-pfe
cp backend/.env.example backend/.env     # puis changer DJANGO_SECRET_KEY et POSTGRES_PASSWORD
docker compose up -d --build
docker compose exec backend python manage.py createsuperuser
```

| Adresse | Service |
|---|---|
| http://localhost:3000 | Site vitrine et connexion |
| http://localhost:3001 | Tableaux de bord |
| http://localhost:8000/admin | Administration Django |

L'application mobile se lance avec Flutter : voir [`mobile/`](mobile/README.md).
Pour développer sans Docker, chaque partie a son README.

## Structure du dépôt

| Dossier | Contenu | Technologies |
|---|---|---|
| [`backend/`](backend/README.md) | API REST, base de données, déploiement distribué | Django, DRF, PostgreSQL, Nginx, Docker |
| [`web/`](web/README.md) | Site vitrine et tableaux de bord des six rôles | Next.js, React, TypeScript, Tailwind |
| [`mobile/`](mobile/README.md) | Application mobile des parents | Flutter, Dart |

## Auteur

**Babah Med Yahya** — Projet de fin d'études (PFE).
