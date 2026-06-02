# Medrasty

Monorepo local avec deux applications :

| Dossier | Stack | URL dev | Rôle |
|---------|--------|---------|------|
| `landing/` | Next.js 14 | http://localhost:3000 | **Page d'accueil** publique, portails par rôle |
| `front-my-app/` | Create React App | http://localhost:3001 | **Tableaux de bord** (Super Admin, Directeur, Secrétaire, etc.) |

## Démarrage

```bash
# À la racine (installe concurrently + lance les deux apps)
npm install
npm run install:all
npm run dev
```

Ou séparément :

```bash
npm run dev:landing    # port 3000
npm run dev:dashboard  # port 3001
```

## Navigation

- Ouvrez **http://localhost:3000** → landing Medrasty
- Depuis les portails (« Ouvrir le tableau de bord »), vous êtes redirigé vers le CRA :

| Rôle landing | Dashboard CRA |
|--------------|----------------|
| Super Admin | http://localhost:3001/ |
| Directeur | http://localhost:3001/manager |
| Secrétaire | http://localhost:3001/secretary |
| Superviseur | http://localhost:3001/supervisor |
| Enseignant | http://localhost:3001/teacher |
| Parent | http://localhost:3001/parent |

Variables d'environnement :

- `landing/.env.local` → `NEXT_PUBLIC_DASHBOARD_URL`
- `front-my-app/.env` → `PORT`, `REACT_APP_LANDING_URL`

Le logo / marque dans les sidebars du dashboard renvoie vers la landing.
