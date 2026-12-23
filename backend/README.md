<div align="center">

# Medrasty — API Backend

**Plateforme de gestion scolaire et universitaire**
API REST qui alimente le site web et l'application mobile Medrasty.

![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-6.0-092E20?logo=django&logoColor=white)
![DRF](https://img.shields.io/badge/Django%20REST-3.17-A30000)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-load%20balancer-009639?logo=nginx&logoColor=white)

[Fonctionnalités](#fonctionnalités) · [Architecture](#architecture) · [Démarrage](#démarrage-rapide) · [API](#aperçu-de-lapi) · [Tests](#tests)

</div>

---

## À propos

Medrasty centralise la vie d'un établissement — **école** (primaire, collège, lycée) ou **université** (départements, spécialités, licence, master) — dans une seule plateforme : inscriptions, classes, notes, bulletins, absences, messagerie et réclamations.

Ce dépôt contient l'**API backend**. Les autres parties du projet :

| Dépôt | Contenu |
|---|---|
| **systeme-medrasty-backend** (ici) | API REST Django, base de données, déploiement Docker |
| [systeme-medrasty-front-end](https://github.com/Babah20253/systeme-medrasty-front-end) | Site vitrine (Next.js) et tableaux de bord (React) |
| systeme-medrasty-mobile | Application mobile parents (Flutter) |

## Fonctionnalités

Six rôles, chacun limité à son périmètre : un utilisateur ne voit que **son établissement**, un parent que **ses enfants**, un enseignant que **ses classes**.

| Rôle | Ce qu'il fait |
|---|---|
| **Super-administrateur** | Crée les établissements et leurs directeurs, définit la structure académique (cycles, niveaux, matières, modules), suit les statistiques globales |
| **Directeur** | Gère son établissement : secrétaires, validation des demandes, statistiques |
| **Secrétaire** | Inscrit les élèves, crée les classes, affecte les enseignants, traite les inscriptions en ligne et les réclamations |
| **Enseignant** | Saisit les notes ; les moyennes et bulletins (PDF) sont calculés automatiquement |
| **Surveillant** | Enregistre absences et incidents, envoie des annonces ciblées |
| **Parent** | Suit notes, absences, incidents et annonces ; échange avec l'établissement |

**Fonctions transverses**
- Authentification **JWT**, réinitialisation du mot de passe par **code OTP envoyé par SMS**
- **Inscription en ligne** par lien public, avec formulaire personnalisable
- **Bulletins PDF** (ReportLab) et **import / export Excel** (openpyxl)
- **Messagerie** interne, **notifications** automatiques (nouvelle note, absence, incident)
- **Réclamations** avec suivi par ticket
- **Journal d'activité** de toutes les actions sensibles

## Architecture

```mermaid
flowchart LR
    W[Site web<br/>Next.js + React] --> N
    M[App mobile<br/>Flutter] --> N
    N[Nginx<br/>répartiteur de charge] --> B1[Django #1]
    N --> B2[Django #2]
    N --> B3[Django #3]
    B1 & B2 & B3 --> P[(PostgreSQL)]
    B1 & B2 & B3 --> V[[Volume media partagé]]
    B1 & B2 & B3 -.SMS OTP.-> S[API Chinguisoft]
```

Le backend est **sans état** : Nginx répartit les requêtes entre plusieurs copies de Django. Si une copie tombe, les autres prennent le relais.

| Module Django | Rôle |
|---|---|
| `accounts` | Utilisateurs, rôles, profils, authentification |
| `schools` | Établissements et documents |
| `academics` | Années, cycles, niveaux, classes, matières, élèves, affectations |
| `operations` | Notes, absences, incidents, bulletins |
| `enrollment` | Formulaires et liens d'inscription en ligne |
| `messaging` | Messagerie interne |
| `notifications` | Annonces, notifications, envoi des SMS |
| `reclamations` | Tickets de réclamation |
| `imports` | Import en masse depuis Excel |
| `activity_logs` | Journal d'activité |

## Captures d'écran

| Tableau de bord directeur | Saisie des notes | Bulletin PDF |
|---|---|---|
| ![Directeur](docs/screenshots/dashboard-directeur.png) | ![Notes](docs/screenshots/saisie-notes.png) | ![Bulletin](docs/screenshots/bulletin-pdf.png) |

## Démarrage rapide

### Avec Docker (recommandé)

Prérequis : [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/Babah20253/systeme-medrasty-backend.git
cd systeme-medrasty-backend
cp .env.example .env        # puis changer DJANGO_SECRET_KEY et POSTGRES_PASSWORD
docker compose up -d --build
docker compose exec backend python manage.py createsuperuser
```

L'API répond sur **http://localhost:8000**. Détails, démonstration de la répartition de charge et migration des données : [DOCKER.md](DOCKER.md).

### En local (développement)

```bash
python -m venv .venv
.venv\Scripts\activate          # Linux / macOS : source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Sans configuration, le mode local utilise **SQLite** et `DEBUG=True`. Pour l'envoi des SMS, créer un fichier `.env.local` avec `CHINGUISOFT_VALIDATION_KEY` et `CHINGUISOFT_VALIDATION_TOKEN`.

## Configuration

| Variable | Rôle | Défaut |
|---|---|---|
| `DJANGO_SECRET_KEY` | Clé secrète Django (obligatoire si `DEBUG=False`) | clé de développement |
| `DJANGO_DEBUG` | Mode debug | `True` |
| `DJANGO_ALLOWED_HOSTS` | Hôtes autorisés, séparés par des virgules | `*` |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Active PostgreSQL ; sinon SQLite | — |
| `CHINGUISOFT_VALIDATION_KEY`, `CHINGUISOFT_VALIDATION_TOKEN` | Envoi des SMS OTP | — |

Les fichiers `.env` et `.env.local` sont ignorés par git : aucun secret n'est versionné.

## Aperçu de l'API

Toutes les routes sont préfixées par `/api/` et attendent l'en-tête `Authorization: Bearer <token>`, sauf la connexion, l'OTP et l'inscription publique.

| Méthode | Route | Description |
|---|---|---|
| `POST` | `/api/accounts/login/` | Connexion, renvoie les jetons JWT et le rôle |
| `POST` | `/api/token/refresh/` | Renouvelle le jeton d'accès |
| `GET` | `/api/accounts/users/me/` | Profil de l'utilisateur connecté |
| `GET/POST` | `/api/schools/` | Établissements (super-admin) |
| `GET/POST` | `/api/academics/classes/` | Classes de l'établissement |
| `GET/POST` | `/api/academics/students/` | Élèves |
| `GET/POST` | `/api/operations/grades/` | Notes |
| `GET/POST` | `/api/operations/absences/` | Absences |
| `GET` | `/api/messaging/inbox/` | Messages reçus |
| `GET/POST` | `/api/enrollment/public/<code>/form/` | Formulaire d'inscription public |

## Tests

```bash
python manage.py test
```

90 tests couvrent les rôles, les permissions, la structure académique, la saisie des notes et la création des établissements.

## Auteur

**Babah** — Projet de fin d'études (PFE).
