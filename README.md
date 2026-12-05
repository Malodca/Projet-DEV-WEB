# EventHub

Projet de développement web (Front React / Back Node.js) — Thème 1 : gestion d'événements.

Les utilisateurs consultent les événements publiés et gèrent leurs inscriptions. Les administrateurs
créent, modifient et suppriment les événements ainsi que leurs paramètres (catégories, lieux), et
gèrent les utilisateurs et les inscriptions.

Équipe : Malo, Ulysse, Redouane.

## Stack

- Back : Node.js, Express 5, Sequelize, PostgreSQL, JWT, bcrypt
- Front : React 19, Vite, React Router

## Prérequis

- Node.js 22 (minimum 20.6, pour l'option `--env-file`)
- PostgreSQL 15 ou plus, qui tourne en local sur le port 5432

## 0. Récupérer le projet

```bash
git clone https://github.com/Malodca/Projet-DEV-WEB.git
cd Projet-DEV-WEB
```

## 1. Créer la base de données

Avec le SQL Shell (psql) ou pgAdmin, connecté en tant que `postgres` :

```sql
CREATE DATABASE eventhub;
```

## 2. Lancer le back

```bash
cd backend
cp .env.example .env
npm install
npm run migrate
npm run seed
npm run dev
```

Avant `npm run migrate`, ouvrir `backend/.env` et remplacer `MOT_DE_PASSE_POSTGRES` par le mot de
passe de l'utilisateur `postgres` choisi à l'installation de PostgreSQL.

L'API répond sur http://localhost:3000/api (test : http://localhost:3000/api/health).

## 3. Lancer le front

Dans un deuxième terminal :

```bash
cd frontend
npm install
npm run dev
```

Le site est sur http://localhost:5173.

## Variables d'environnement (`backend/.env`)

| Variable | Exemple |
|---|---|
| `DATABASE_URL` | `postgres://postgres:motdepasse@localhost:5432/eventhub` |
| `JWT_SECRET` | obligatoire, 32 caractères min. : `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `PORT` | `3000` |
| `FRONTEND_URL` | optionnelle, URL(s) autorisées par CORS (défaut `http://localhost:5173,http://localhost:4173`) |

Côté front, `VITE_API_URL` est optionnelle (par défaut `http://localhost:3000/api`).

## Comptes de démonstration

| Rôle | Login | Mot de passe |
|---|---|---|
| Admin | `admin` | `Admin1234!` |
| User | `alice` | `Alice1234!` |
| User | `bob` | `Bob12345!` |

Réinitialiser les données de démo : `npm run reset` dans `backend/`.

⚠️ Ces mots de passe sont publics : le seed refuse de tourner si `NODE_ENV=production`.

## Fonctionnalités

Visiteur :
- liste des événements publiés avec recherche, filtre par catégorie, tri et pagination
- détail d'un événement

Utilisateur connecté :
- inscription / désinscription à un événement (refusée si complet, passé, annulé ou déjà inscrit)
- page « Mes inscriptions »
- modification de son profil (changement de mot de passe avec l'ancien mot de passe)

Administrateur :
- CRUD des événements (brouillon / publié / annulé), des catégories et des lieux
- liste des participants d'un événement et désinscription d'un participant
- liste de toutes les inscriptions
- gestion des utilisateurs (changement de rôle, suppression)

## Sécurité

- Mots de passe hashés avec bcrypt, jamais renvoyés par l'API.
- Authentification par JWT (header `Authorization: Bearer <token>`), l'utilisateur est relu en base
  à chaque requête.
- Les routes d'administration sont protégées par le middleware `checkAdmin` (403 sinon).
- Un utilisateur ne voit que ses propres inscriptions : le filtre `userId` est imposé par le
  serveur.
- Une ressource qui n'appartient pas à l'utilisateur renvoie 404 (on ne révèle pas son existence).
- Les champs reçus sont filtrés avec `pick()` : impossible d'envoyer `role`, `userId` ou
  `createdById`.
- Les brouillons ne sont visibles que par les administrateurs.
- Les scénarios de test sont dans `backend/requests/*.http` (extension VS Code « REST Client »).

## Composants génériques (front)

- `DataTable` : tableau avec colonnes configurables, tri, recherche et pagination côté serveur.
  Utilisé dans Events, MyRegistrations, EventParticipants, AdminRegistrations et AdminCrud.
- `Pagination` : navigation entre les pages, utilisé par DataTable.
- `FormBuilder` : formulaire généré à partir d'une liste de champs, affiche les erreurs de l'API.
  Utilisé dans Login, Register, Profile et AdminCrud.
- `Modal` et `ConfirmModal` : fenêtre modale et modale de confirmation avant une action.
  Utilisés dans EventDetail, MyRegistrations, EventParticipants, AdminRegistrations et AdminCrud.
- `AdminCrud` : page d'administration complète (liste, ajout, modification, suppression).
  Utilisé dans AdminEvents, AdminCategories, AdminVenues et AdminUsers.

Documentation de l'API : [docs/API.md](docs/API.md)

## Vidéo de démonstration

Lien : A_COMPLETER
