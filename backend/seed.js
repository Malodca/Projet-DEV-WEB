import { connection, User, Category, Venue, Event, Registration } from "./models/index.js";

const reset = process.argv.includes("--reset");

// Les comptes de démo ont des mots de passe publics (README) : jamais en production
if (process.env.NODE_ENV === "production") {
  console.error("Seed interdit en production (mots de passe de démo connus de tous)");
  process.exit(1);
}

function inDays(days, hour) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function seed() {
  await connection.sync(reset ? { force: true } : { alter: true });

  if (!reset && (await User.count()) > 0) {
    console.log(
      "La base contient déjà des données, seed ignoré (npm run reset pour tout recréer)",
    );
    return;
  }

  const admin = await User.create({
    username: "admin",
    email: "admin@eventhub.fr",
    password: "Admin1234!",
    role: "ADMIN",
  });
  const alice = await User.create({
    username: "alice",
    email: "alice@eventhub.fr",
    password: "Alice1234!",
  });
  const bob = await User.create({
    username: "bob",
    email: "bob@eventhub.fr",
    password: "Bob12345!",
  });

  const conference = await Category.create({ name: "Conférence", color: "#4f46e5" });
  const concert = await Category.create({ name: "Concert", color: "#db2777" });
  const sport = await Category.create({ name: "Sport", color: "#16a34a" });
  const atelier = await Category.create({ name: "Atelier", color: "#ea580c" });

  const amphi = await Venue.create({
    name: "Amphi Léonard de Vinci",
    address: "12 avenue Léonard de Vinci",
    city: "Courbevoie",
    capacity: 300,
  });
  const salle = await Venue.create({
    name: "Salle des fêtes",
    address: "4 place de la Mairie",
    city: "Nanterre",
    capacity: 500,
  });
  const gymnase = await Venue.create({
    name: "Gymnase du Pôle",
    address: "2 rue de la Défense",
    city: "Courbevoie",
    capacity: 80,
  });
  const fablab = await Venue.create({
    name: "FabLab",
    address: "5 rue des Makers",
    city: "Puteaux",
    capacity: 15,
  });

  const events = await Event.bulkCreate([
    {
      title: "Conférence cybersécurité",
      description: "Les menaces actuelles et des retours d'expérience de SOC.",
      startDate: inDays(7, 14),
      endDate: inDays(7, 18),
      capacity: 200,
      status: "PUBLISHED",
      categoryId: conference.id,
      venueId: amphi.id,
      createdById: admin.id,
    },
    {
      title: "Concert de fin de semestre",
      description: "Les groupes des étudiants du Pôle sur scène.",
      startDate: inDays(21, 20),
      endDate: inDays(21, 23),
      capacity: 400,
      status: "PUBLISHED",
      categoryId: concert.id,
      venueId: salle.id,
      createdById: admin.id,
    },
    {
      title: "Tournoi de futsal",
      description: "Équipes de 5, inscription individuelle.",
      startDate: inDays(10, 10),
      endDate: inDays(10, 17),
      capacity: 40,
      status: "PUBLISHED",
      categoryId: sport.id,
      venueId: gymnase.id,
      createdById: admin.id,
    },
    {
      title: "Atelier impression 3D",
      description: "Initiation à la modélisation et à l'impression 3D.",
      startDate: inDays(5, 14),
      endDate: inDays(5, 17),
      capacity: 2,
      status: "PUBLISHED",
      categoryId: atelier.id,
      venueId: fablab.id,
      createdById: admin.id,
    },
    {
      title: "Hackathon IA",
      description: "Événement en préparation.",
      startDate: inDays(45, 9),
      endDate: inDays(46, 18),
      capacity: 120,
      status: "DRAFT",
      categoryId: conference.id,
      venueId: amphi.id,
      createdById: admin.id,
    },
    {
      title: "Soirée jeux de société",
      description: "Annulée faute de salle.",
      startDate: inDays(3, 19),
      endDate: inDays(3, 23),
      capacity: 30,
      status: "CANCELLED",
      categoryId: atelier.id,
      venueId: fablab.id,
      createdById: admin.id,
    },
    {
      title: "Meetup DevOps",
      description: "Kubernetes, CI/CD et monitoring.",
      startDate: inDays(-10, 18),
      endDate: inDays(-10, 21),
      capacity: 60,
      status: "PUBLISHED",
      categoryId: conference.id,
      venueId: amphi.id,
      createdById: admin.id,
    },
    {
      title: "Afterwork de rentrée",
      description: "Rencontre entre étudiants.",
      startDate: inDays(14, 19),
      endDate: inDays(14, 22),
      capacity: 50,
      status: "PUBLISHED",
      categoryId: concert.id,
      venueId: gymnase.id,
      createdById: admin.id,
    },
    {
      title: "Initiation escalade",
      description: "Séance découverte encadrée.",
      startDate: inDays(12, 16),
      endDate: inDays(12, 18),
      capacity: 12,
      status: "PUBLISHED",
      categoryId: sport.id,
      venueId: gymnase.id,
      createdById: admin.id,
    },
    {
      title: "Atelier soudure électronique",
      description: "Monter son premier circuit.",
      startDate: inDays(18, 14),
      endDate: inDays(18, 17),
      capacity: 10,
      status: "PUBLISHED",
      categoryId: atelier.id,
      venueId: fablab.id,
      createdById: admin.id,
    },
    {
      title: "Conférence Green IT",
      description: "Mesurer et réduire l'impact du numérique.",
      startDate: inDays(25, 10),
      endDate: inDays(25, 12),
      capacity: 150,
      status: "PUBLISHED",
      categoryId: conference.id,
      venueId: amphi.id,
      createdById: admin.id,
    },
    {
      title: "Tournoi de badminton",
      description: "Simple et double.",
      startDate: inDays(30, 9),
      endDate: inDays(30, 18),
      capacity: 32,
      status: "PUBLISHED",
      categoryId: sport.id,
      venueId: gymnase.id,
      createdById: admin.id,
    },
  ]);

  await Registration.bulkCreate([
    { userId: alice.id, eventId: events[0].id },
    { userId: alice.id, eventId: events[3].id },
    { userId: bob.id, eventId: events[3].id },
    { userId: bob.id, eventId: events[1].id },
    { userId: alice.id, eventId: events[6].id },
  ]);

  console.log("Seed terminé");
}

seed().then(() => connection.close());