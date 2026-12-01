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
| `JWT_SECRET` | une chaîne longue et aléatoire |
| `PORT` | `3000` |

Côté front, `VITE_API_URL` est optionnelle (par défaut `http://localhost:3000/api`).

## Comptes de démonstration

| Rôle | Login | Mot de passe |
|---|---|---|
| Admin | `admin` | `Admin1234!` |
| User | `alice` | `Alice1234!` |
| User | `bob` | `Bob12345!` |

Réinitialiser les données de démo : `npm run reset` dans `backend/`.
