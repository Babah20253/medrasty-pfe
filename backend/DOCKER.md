# Medrasty — tout le projet dans Docker

Depuis le dossier **PROJET_PFE** (racine) :

```
docker compose up -d --build
```

| Adresse | Service |
|---|---|
| http://localhost:3000 | Landing (Next.js) |
| http://localhost:3001 | Dashboard (React, servi par Nginx) |
| http://localhost:8000 | API : Nginx → 3 copies Django → PostgreSQL |

Le fichier `PROJET_PFE/docker-compose.yml` inclut celui du backend (`version 1.1/docker-compose.yml`)
et ajoute la landing et le dashboard. L'app Flutter (téléphone) reste hors Docker :
elle appelle l'API sur le port 8000, comme avant.

Les adresses vues par le navigateur (`http://localhost:8000`, etc.) sont figées au build des fronts :
pour un vrai serveur, changer les `args` dans `PROJET_PFE/docker-compose.yml` puis reconstruire.

---

# Détail du backend distribué

```
                      ┌──► backend (copie 1) ─┐
Navigateur / Flutter ─► Nginx :8000 ──► backend (copie 2) ─┼──► PostgreSQL
                      └──► backend (copie 3) ─┘   + volume "media" partagé
```

Le mode local n'a pas changé : sans fichier `.env` ni Docker,
`python manage.py runserver` utilise toujours SQLite et le dossier `media/`.

## 0. Prérequis

Installer **Docker Desktop** pour Windows (avec WSL 2), puis vérifier :

```
docker --version
docker compose version
```

## 1. Configuration

```
copy .env.example .env
```

Puis ouvrir `.env` et changer au minimum `DJANGO_SECRET_KEY` et `POSTGRES_PASSWORD`.

## 2. Démarrer (3 copies du backend par défaut)

```
docker compose up -d --build
```

- `migrate` applique les migrations et copie les fichiers statiques une seule fois, puis s'arrête.
- Le backend est accessible sur http://localhost:8000 (même adresse qu'avant :
  le front web et l'app Flutter n'ont rien à changer).

Créer un administrateur (base vide) :

```
docker compose exec backend python manage.py createsuperuser
```

## 3. Transférer les données existantes (SQLite → PostgreSQL)

Sur la machine, dans le dossier du backend (avec le `.venv`) :

```
set PYTHONUTF8=1
.venv\Scripts\python manage.py dumpdata --natural-foreign --natural-primary -e contenttypes -e auth.permission -e admin.logentry -e sessions --indent 2 -o data.json
```

Puis, avec Docker lancé :

```
docker compose exec -T backend python manage.py loaddata --format=json - < data.json
```

(Les signaux qui créent années scolaires, périodes et notifications sont ignorés
pendant `loaddata`, sinon l'import échoue sur des doublons.)

Copier les fichiers uploadés (photos, documents) dans le volume partagé :

```
docker compose cp media/. backend:/data/media/
docker compose exec -u root backend chown -R appuser /data/media
```

## 4. Prouver que c'est distribué (démonstration)

Chaque réponse contient l'en-tête `X-Upstream` = l'adresse de la copie qui a répondu :

```
curl -I http://localhost:8000/admin/login/
```

En répétant la commande, l'adresse change : Nginx répartit la charge.

**Tolérance aux pannes** : arrêter une copie, le service continue.

```
docker compose ps
docker stop <nom-d-une-copie-backend>
curl -I http://localhost:8000/admin/login/
```

## 5. Changer le nombre de copies

```
docker compose up -d --scale backend=5
```

Nginx refait la résolution DNS toutes les 5 s : pas besoin de le redémarrer.

## Commandes utiles

| Action | Commande |
|---|---|
| Voir les conteneurs | `docker compose ps` |
| Voir les logs | `docker compose logs -f backend` |
| Tout arrêter | `docker compose down` |
| Tout supprimer, données comprises | `docker compose down -v` ⚠️ |

## Étapes suivantes possibles

- **Redis** : cache partagé et file de tâches (Celery) pour les SMS et notifications.
- **MinIO / S3** : stockage des fichiers, pour répartir les copies sur plusieurs machines
  (le volume `media` ne fonctionne que si toutes les copies sont sur la même machine).
