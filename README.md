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

Avant `npm run migrate`, ouvrir `backend/.env` et :

- remplacer `MOT_DE_PASSE_POSTGRES` par le mot de passe de l'utilisateur `postgres` choisi à
  l'installation de PostgreSQL ;
- remplacer la valeur de `JWT_SECRET` par une chaîne aléatoire d'au moins 32 caractères. Le serveur
  refuse de démarrer sinon. Pour en générer une :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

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
| `JWT_SECRET` | obligatoire, 32 caractères minimum, aléatoire |
| `PORT` | `3000` |

Côté front, `VITE_API_URL` est optionnelle (par défaut `http://localhost:3000/api`).

## Comptes de démonstration

| Rôle | Login | Mot de passe |
|---|---|---|
| Admin | `admin` | `Admin1234!` |
| User | `alice` | `Alice1234!` |
| User | `bob` | `Bob12345!` |

Réinitialiser les données de démo : `npm run reset` dans `backend/` (en local uniquement, le seed est
bloqué en production).

## Tests de l'API

Avec la base de démo et le serveur lancé (`npm run dev`), dans un deuxième terminal :

```bash
cd backend
npm test
```

Les tests vérifient la sécurité (tokens, droits, accès aux données des autres) et les règles métier
(capacité, doublons, brouillons, inscriptions par l'admin).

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
- gestion des utilisateurs : création d'un compte, changement de rôle, suppression (un admin ne
  peut ni modifier son propre rôle ni supprimer son propre compte)
- inscription d'un utilisateur à un événement à sa place (y compris un événement déjà commencé, dans
  la limite des places)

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
- Connexion ratée : toujours le même message « Identifiant ou mot de passe incorrect », que le
  compte existe ou non. Après 10 échecs, les tentatives sont bloquées (429).
- Le secret JWT est obligatoire (32 caractères minimum) : le serveur ne démarre pas sans.
- CORS restreint : seul le front autorisé peut appeler l'API depuis un navigateur.
- Inscriptions faites dans une transaction avec verrou : deux inscriptions simultanées ne peuvent
  pas dépasser la capacité. La capacité d'un événement ne peut pas dépasser celle du lieu.
- Pseudos filtrés (lettres, chiffres, `_ . -`) pour éviter l'injection de HTML.
- Les scénarios de test manuels sont dans `backend/requests/*.http` (extension VS Code « REST
  Client »), les tests automatiques dans `backend/tests/api.test.js`.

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

Lien : https://drive.google.com/file/d/1uEBK-V4YNKOXqA7FAhmTsHc-RetN-d53/view?usp=sharing
