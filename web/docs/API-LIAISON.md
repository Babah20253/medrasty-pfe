# Liaison API — Flutter Integration Guide

Documentation de liaison entre l'API backend (Django REST Framework + JWT) et le frontend Flutter.

## Base URL
```
https://<votre-domaine>/api/
```
Toutes les URLs dans ce dossier sont relatives à cette base.

## Authentification
Tous les endpoints (sauf login, reset password, OTP) nécessitent un header JWT :
```
Authorization: Bearer <access_token>
```

## Format général des erreurs
```json
{ "detail": "Message d'erreur." }
```
ou par champ :
```json
{ "phone": ["Ce champ est obligatoire."], "role": ["Valeur invalide."] }
```

## Pagination standard
Les listes retournent :
```json
{
  "count": 42,
  "next": "https://.../api/resource/?page=2",
  "previous": null,
  "results": [ ... ]
}
```

## Fichiers par rôle

| Fichier | Rôle | Description |
|---------|------|-------------|
| [auth.md](auth.md) | Tous | Login, tokens, reset mot de passe, OTP |
| [superadmin.md](superadmin.md) | SuperAdmin | Gestion globale : institutions, directeurs, structure académique, stats |
| [director.md](director.md) | Directeur | Gestion école/université : staff, étudiants, classes, changements de classe |
| [secretary.md](secretary.md) | Secrétaire | Création étudiants/staff, demandes de changement de classe |
| [teacher.md](teacher.md) | Professeur | Saisie des notes, consultation des classes et bulletins |
| [supervisor.md](supervisor.md) | Surveillant | Absences, incidents, annonces |
| [parent.md](parent.md) | Parent | Profil enfant, notes, absences, incidents, notifications |

## Codes HTTP utilisés

| Code | Signification |
|------|---------------|
| 200 | Succès (GET, PATCH, action) |
| 201 | Créé avec succès (POST) |
| 204 | Supprimé (DELETE) |
| 400 | Données invalides |
| 401 | Non authentifié |
| 403 | Accès interdit (mauvais rôle) |
| 404 | Ressource introuvable |
