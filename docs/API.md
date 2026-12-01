# API EventHub

Base : `http://localhost:3000/api`

Les listes acceptent les paramètres `page`, `itemsPerPage` (max 100), `sort` (ex : `startDate` ou
`-startDate`) et `q` (recherche) et renvoient :

```json
{ "items": [], "total": 0, "page": 1, "itemsPerPage": 10 }
```

Les erreurs de validation renvoient `422` :

```json
{ "message": "Données invalides", "errors": { "email": ["Email invalide"] } }
```

## Entités

| Entité | Champs |
|---|---|
| User | id, username, email, password (hashé), role (USER, ADMIN) |
| Event | id, title, description, startDate, endDate, capacity, status, categoryId, venueId |
| Category | id, name, color |
| Venue | id, name, address, city, capacity |
| Registration | id, userId, eventId (couple unique) |

## Routes

Filtres de `GET /events` : `status` (admin), `categoryId`, `venueId`, `upcoming=true`.
Statuts d'un événement : `DRAFT`, `PUBLISHED`, `CANCELLED`.
`GET /registrations?mine=true` permet à un admin de ne voir que ses propres inscriptions.

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | /auth/register | public | créer un compte (toujours USER) |
| POST | /auth/login | public | `{ login, password }` → `{ token, user }` |
| GET | /auth/me | connecté | utilisateur courant |
| GET | /events | public | événements publiés (admin : tous) |
| GET | /events/:id | public | détail (brouillon : admin uniquement) |
| POST | /events | admin | créer |
| PATCH | /events/:id | admin | modifier (capacité ≥ nombre d'inscrits) |
| DELETE | /events/:id | admin | supprimer |
| GET | /events/:eventId/registrations | admin | participants |
| POST | /events/:eventId/registrations | connecté | s'inscrire |
| GET | /registrations | connecté | user : les siennes ; admin : toutes |
| GET | /registrations/:id | propriétaire ou admin | détail |
| DELETE | /registrations/:id | propriétaire ou admin | annuler |
| GET | /categories, /categories/:id | public | liste / détail |
| POST, PATCH, DELETE | /categories(/:id) | admin | gestion |
| GET | /venues, /venues/:id | public | liste / détail |
| POST, PATCH, DELETE | /venues(/:id) | admin | gestion |
| GET | /users | admin | liste (filtre `role`) |
| GET | /users/:id | soi-même ou admin | détail |
| PATCH | /users/:id | soi-même ou admin | modifier (role : admin uniquement) |
| DELETE | /users/:id | admin | supprimer (pas soi-même) |

## Matrice des droits

| Action | Visiteur | User | Admin |
|---|---|---|---|
| Voir les événements publiés | oui | oui | oui |
| Voir les brouillons | non | non | oui |
| S'inscrire / se désinscrire | non | oui (pour soi) | oui |
| Voir les inscriptions | non | les siennes | toutes |
| Gérer événements, catégories, lieux | non | non | oui |
| Gérer les utilisateurs | non | son profil | oui |

## Codes de retour

| Code | Cas |
|---|---|
| 200 / 201 / 204 | succès |
| 401 | pas connecté ou token invalide |
| 403 | action réservée aux administrateurs |
| 404 | introuvable ou n'appartient pas à l'utilisateur |
| 409 | conflit (déjà inscrit, complet, passé, annulé) |
| 422 | données invalides |
