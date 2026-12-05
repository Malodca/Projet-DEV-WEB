// Tests d'intégration de l'API (sécurité + règles métier).
//
// Prérequis : une base de TEST seedée (npm run reset) et le serveur lancé.
//   1. npm run dev            (dans un terminal)
//   2. npm test               (dans un autre terminal)
// Variable optionnelle : API_URL (par défaut http://localhost:3000/api)
//
// ⚠️ Les tests créent des utilisateurs / événements : ne pas lancer sur une base de prod.

import { test, before } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

const API = process.env.API_URL || "http://localhost:3000/api";
const run = Date.now().toString(36);

async function api(path, { method = "GET", body, token, rawBody } = {}) {
  const headers = {};
  if (body !== undefined || rawBody !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch(API + path, {
    method,
    headers,
    body: rawBody ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, data };
}

async function login(login, password) {
  const { status, data } = await api("/auth/login", { method: "POST", body: { login, password } });
  assert.equal(status, 200, `login ${login} impossible`);
  return data;
}

let admin, alice, bob;

before(async () => {
  admin = await login("admin", "Admin1234!");
  alice = await login("alice", "Alice1234!");
  bob = await login("bob", "Bob12345!");
});

// ---------------------------------------------------------------- Auth / JWT

test("un token forgé avec le secret d'exemple (.env.example) est refusé", async () => {
  const forged = jwt.sign({ role: "ADMIN" }, "remplace-moi-par-une-longue-chaine-aleatoire", {
    subject: admin.user.id,
  });
  const { status } = await api("/users", { token: forged });
  assert.equal(status, 401);
});

test("un token non signé (alg: none) est refusé", async () => {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ sub: admin.user.id, role: "ADMIN" })).toString(
    "base64url",
  );
  const { status } = await api("/users", { token: `${header}.${payload}.` });
  assert.equal(status, 401);
});

test("un token modifié (payload altéré) est refusé", async () => {
  const [h, , s] = alice.token.split(".");
  const payload = Buffer.from(JSON.stringify({ sub: admin.user.id, role: "ADMIN" })).toString(
    "base64url",
  );
  const { status } = await api("/users", { token: `${h}.${payload}.${s}` });
  assert.equal(status, 401);
});

test("mauvais mot de passe -> 401 avec un message générique", async () => {
  const a = await api("/auth/login", { method: "POST", body: { login: "alice", password: "nope1234" } });
  const b = await api("/auth/login", { method: "POST", body: { login: "inconnu", password: "nope1234" } });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.data.message, b.data.message);
  assert.equal(a.data.message, "Identifiant ou mot de passe incorrect");
});

test("login avec des types inattendus (injection d'objet) -> 401", async () => {
  const { status } = await api("/auth/login", {
    method: "POST",
    body: { login: { $ne: null }, password: { $ne: null } },
  });
  assert.equal(status, 401);
});

// ---------------------------------------------------------------- Inscription / hachage

test("register : le rôle envoyé est ignoré et le mot de passe n'est jamais renvoyé", async () => {
  const { status, data } = await api("/auth/register", {
    method: "POST",
    body: { username: `hack_${run}`, email: `hack_${run}@test.fr`, password: "Password123", role: "ADMIN" },
  });
  assert.equal(status, 201);
  assert.equal(data.user.role, "USER");
  assert.equal(data.user.password, undefined);

  const me = await api("/auth/me", { token: data.token });
  assert.equal(me.data.password, undefined);
});

test("le mot de passe est haché (bcrypt) : connexion OK avec le clair", async () => {
  const username = `hash_${run}`;
  await api("/auth/register", {
    method: "POST",
    body: { username, email: `${username}@test.fr`, password: "Password123" },
  });
  await login(username, "Password123");
});

test("register : mot de passe trop court -> 422", async () => {
  const { status, data } = await api("/auth/register", {
    method: "POST",
    body: { username: `short_${run}`, email: `short_${run}@test.fr`, password: "abc" },
  });
  assert.equal(status, 422);
  assert.ok(data.errors.password);
});

test("register : mot de passe non-string -> 422 (pas d'erreur 500)", async () => {
  const { status } = await api("/auth/register", {
    method: "POST",
    body: { username: `num_${run}`, email: `num_${run}@test.fr`, password: 123456789 },
  });
  assert.equal(status, 422);
});

test("register : mot de passe > 72 octets refusé (bcrypt tronque au-delà)", async () => {
  const { status } = await api("/auth/register", {
    method: "POST",
    body: { username: `long_${run}`, email: `long_${run}@test.fr`, password: "a".repeat(80) },
  });
  assert.equal(status, 422);
});

test("register : email en double (casse différente) -> 422", async () => {
  const { status } = await api("/auth/register", {
    method: "POST",
    body: { username: `dup_${run}`, email: "ALICE@eventhub.fr", password: "Password123" },
  });
  assert.equal(status, 422);
});

// ---------------------------------------------------------------- Droits / IDs

test("un user ne peut pas lister les utilisateurs", async () => {
  const { status } = await api("/users", { token: alice.token });
  assert.equal(status, 403);
});

test("un user ne peut pas lire le profil d'un autre (IDOR) -> 404", async () => {
  const { status } = await api(`/users/${bob.user.id}`, { token: alice.token });
  assert.equal(status, 404);
});

test("un user ne peut pas se promouvoir ADMIN via PATCH", async () => {
  const { status, data } = await api(`/users/${alice.user.id}`, {
    method: "PATCH",
    token: alice.token,
    body: { role: "ADMIN" },
  });
  assert.equal(status, 200);
  assert.equal(data.role, "USER");
});

test("changer son mot de passe exige le mot de passe actuel", async () => {
  const { status } = await api(`/users/${alice.user.id}`, {
    method: "PATCH",
    token: alice.token,
    body: { password: "NouveauMdp123" },
  });
  assert.equal(status, 422);
});

test("ID non-UUID -> 404 (pas d'erreur 500)", async () => {
  const { status } = await api("/events/1' OR '1'='1");
  assert.equal(status, 404);
});

test("tri sur un champ interdit (password) -> ignoré", async () => {
  const { status } = await api("/users?sort=password", { token: admin.token });
  assert.equal(status, 200);
});

test("JSON malformé -> 400", async () => {
  const { status } = await api("/auth/login", { method: "POST", rawBody: "{pas du json" });
  assert.equal(status, 400);
});

// ---------------------------------------------------------------- Événements / inscriptions

async function createEvent(capacity, status = "PUBLISHED") {
  const start = new Date(Date.now() + 7 * 864e5);
  const end = new Date(Date.now() + 7 * 864e5 + 3600e3);
  const res = await api("/events", {
    method: "POST",
    token: admin.token,
    body: { title: `Test ${run} ${Math.random()}`, startDate: start, endDate: end, capacity, status },
  });
  assert.equal(res.status, 201);
  return res.data;
}

test("un brouillon (DRAFT) est invisible pour un user", async () => {
  const draft = await createEvent(10, "DRAFT");
  const { status } = await api(`/events/${draft.id}`, { token: alice.token });
  assert.equal(status, 404);
  const reg = await api(`/events/${draft.id}/registrations`, { method: "POST", token: alice.token });
  assert.equal(reg.status, 404);
});

test("un user ne peut pas créer d'événement", async () => {
  const { status } = await api("/events", { method: "POST", token: alice.token, body: { title: "x" } });
  assert.equal(status, 403);
});

test("double inscription au même événement -> 409", async () => {
  const event = await createEvent(10);
  const first = await api(`/events/${event.id}/registrations`, { method: "POST", token: bob.token });
  const second = await api(`/events/${event.id}/registrations`, { method: "POST", token: bob.token });
  assert.equal(first.status, 201);
  assert.equal(second.status, 409);
});

test("inscriptions simultanées : la capacité n'est jamais dépassée", async () => {
  const event = await createEvent(1);
  const users = await Promise.all(
    Array.from({ length: 8 }, async (_, i) => {
      const username = `race${i}_${run}`;
      const { data } = await api("/auth/register", {
        method: "POST",
        body: { username, email: `${username}@test.fr`, password: "Password123" },
      });
      return data.token;
    }),
  );
  const results = await Promise.all(
    users.map((token) => api(`/events/${event.id}/registrations`, { method: "POST", token })),
  );
  const ok = results.filter((r) => r.status === 201).length;
  assert.equal(ok, 1, `${ok} inscriptions acceptées pour 1 place`);
});

test("un user ne peut pas annuler l'inscription d'un autre", async () => {
  const event = await createEvent(10);
  const reg = await api(`/events/${event.id}/registrations`, { method: "POST", token: bob.token });
  const { status } = await api(`/registrations/${reg.data.id}`, {
    method: "DELETE",
    token: alice.token,
  });
  assert.equal(status, 404);
});

// ================================================================ Checklist sécurité (14 points)

async function getVenue() {
  const { data } = await api("/venues?sort=capacity");
  return data.items[0]; // le plus petit lieu
}

// 1. /admin : routes d'administration sans être admin
test("[1] routes admin : 401 sans token, 403 pour un user", async () => {
  const adminRoutes = [
    ["GET", "/users"],
    ["POST", "/events"],
    ["POST", "/categories"],
    ["POST", "/venues"],
    ["DELETE", `/users/${bob.user.id}`],
    ["GET", `/events/00000000-0000-0000-0000-000000000000/registrations`],
  ];
  for (const [method, path] of adminRoutes) {
    const anon = await api(path, { method, body: method === "GET" ? undefined : {} });
    const user = await api(path, { method, token: alice.token, body: method === "GET" ? undefined : {} });
    assert.equal(anon.status, 401, `${method} ${path} sans token`);
    assert.equal(user.status, 403, `${method} ${path} en user`);
  }
});

// 2. Changer l'ID : voir les inscriptions d'un autre via le filtre userId
test("[2] un user ne voit que ses inscriptions, même avec ?userId=autre", async () => {
  const { status, data } = await api(`/registrations?userId=${bob.user.id}`, { token: alice.token });
  assert.equal(status, 200);
  assert.ok(data.items.every((r) => r.userId === alice.user.id));
});

// 4. Le prix : champs envoyés par le client (ici userId) ignorés
test("[4] s'inscrire en envoyant le userId d'un autre -> inscrit soi-même", async () => {
  const event = await createEvent(10);
  const { status, data } = await api(`/events/${event.id}/registrations`, {
    method: "POST",
    token: alice.token,
    body: { userId: bob.user.id },
  });
  assert.equal(status, 201);
  assert.equal(data.userId, alice.user.id);
});

// 5. Quantité -1 : valeurs négatives / absurdes
test("[5] capacité -1, 0, 1.5, texte ou énorme -> 422", async () => {
  for (const capacity of [-1, 0, 1.5, "abc", 1e9]) {
    const start = new Date(Date.now() + 864e5);
    const { status } = await api("/events", {
      method: "POST",
      token: admin.token,
      body: { title: "Capacité", startDate: start, endDate: new Date(+start + 3600e3), capacity },
    });
    assert.equal(status, 422, `capacity=${capacity}`);
  }
});

test("[5] capacité supérieure à celle du lieu -> 422", async () => {
  const venue = await getVenue();
  const start = new Date(Date.now() + 864e5);
  const { status, data } = await api("/events", {
    method: "POST",
    token: admin.token,
    body: {
      title: "Trop de monde",
      startDate: start,
      endDate: new Date(+start + 3600e3),
      capacity: venue.capacity + 1,
      venueId: venue.id,
    },
  });
  assert.equal(status, 422);
  assert.ok(data.errors.capacity);
});

test("[5] pagination négative ou géante -> bornée", async () => {
  const neg = await api("/events?page=-1&itemsPerPage=-1");
  const big = await api("/events?itemsPerPage=1000000");
  assert.equal(neg.status, 200);
  assert.equal(neg.data.page, 1);
  assert.ok(big.data.itemsPerPage <= 100);
});

// 6. Faux paiement : contourner les règles métier via l'API
test("[6] inscription à un événement annulé -> 409", async () => {
  const event = await createEvent(10, "CANCELLED");
  const { status } = await api(`/events/${event.id}/registrations`, { method: "POST", token: alice.token });
  assert.equal(status, 409);
});

// 7 + 9. Code promo x100 / code de connexion : requêtes répétées (brute-force)
test("[7][9] brute-force du login bloqué (429) après 10 échecs", async () => {
  const login = `brute_${run}`;
  let last;
  for (let i = 0; i < 11; i++) {
    last = await api("/auth/login", { method: "POST", body: { login, password: `essai${i}xx` } });
  }
  assert.equal(last.status, 429);
});

// 8. Admin : se donner le rôle admin (déjà testé plus haut : register + PATCH)

// 11. Script dans le pseudo
test("[11] pseudo contenant du HTML/JS -> 422", async () => {
  const { status } = await api("/auth/register", {
    method: "POST",
    body: { username: "<script>alert(1)</script>", email: `xss_${run}@test.fr`, password: "Password123" },
  });
  assert.equal(status, 422);
});

test("[11] couleur de catégorie injectée dans un style -> 422", async () => {
  const { status } = await api("/categories", {
    method: "POST",
    token: admin.token,
    body: { name: `XSS ${run}`, color: "red;background:url(javascript:alert(1))" },
  });
  assert.equal(status, 422);
});

// 13. Mots de passe / infos techniques qui fuient
test("[13] aucun mot de passe (même haché) dans la liste des users", async () => {
  const { data } = await api("/users?itemsPerPage=100", { token: admin.token });
  assert.ok(data.items.length > 0);
  assert.ok(data.items.every((u) => u.password === undefined));
});

test("[13] le serveur n'annonce pas sa techno (X-Powered-By)", async () => {
  const res = await fetch(API + "/health");
  assert.equal(res.headers.get("x-powered-by"), null);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
});

// 14. Ta base de données : injection SQL
test("[14] injection SQL dans la recherche -> pas d'erreur, pas de fuite", async () => {
  for (const q of ["' OR 1=1 --", "'; DROP TABLE \"Users\"; --", "%' OR '1'='1"]) {
    const { status } = await api(`/events?q=${encodeURIComponent(q)}`);
    assert.equal(status, 200, q);
  }
  const users = await api("/users", { token: admin.token });
  assert.equal(users.status, 200); // la table existe toujours
});

test("[14] CORS : un site inconnu ne peut pas appeler l'API depuis un navigateur", async () => {
  const res = await fetch(API + "/health", { headers: { Origin: "https://site-malveillant.com" } });
  assert.equal(res.headers.get("access-control-allow-origin"), null);
  const ok = await fetch(API + "/health", { headers: { Origin: "http://localhost:5173" } });
  assert.equal(ok.headers.get("access-control-allow-origin"), "http://localhost:5173");
});

test("admin : POST /users crée un compte sans renvoyer le mot de passe", async () => {
  const username = `cree_${run}`;
  const { status, data } = await api("/users", {
    method: "POST",
    token: admin.token,
    body: { username, email: `${username}@test.fr`, password: "Password123" },
  });
  assert.equal(status, 201);
  assert.equal(data.role, "USER");
  assert.equal(data.password, undefined);
  await login(username, "Password123");
});

test("admin : POST /users avec un email déjà pris -> 422", async () => {
  const { status } = await api("/users", {
    method: "POST",
    token: admin.token,
    body: { username: `doublon_${run}`, email: "alice@eventhub.fr", password: "Password123" },
  });
  assert.equal(status, 422);
});

test("user : POST /users -> 403", async () => {
  const { status } = await api("/users", {
    method: "POST",
    token: alice.token,
    body: { username: `pirate_${run}`, email: `pirate_${run}@test.fr`, password: "Password123" },
  });
  assert.equal(status, 403);
});

test("admin : inscrit un autre utilisateur, puis doublon -> 409", async () => {
  const event = await createEvent(10);
  const first = await api(`/events/${event.id}/registrations`, {
    method: "POST",
    token: admin.token,
    body: { userId: bob.user.id },
  });
  assert.equal(first.status, 201);
  assert.equal(first.data.userId, bob.user.id);
  const second = await api(`/events/${event.id}/registrations`, {
    method: "POST",
    token: admin.token,
    body: { userId: bob.user.id },
  });
  assert.equal(second.status, 409);
  assert.equal(second.data.message, "Cet utilisateur est déjà inscrit à cet événement");
});

test("admin : userId inexistant -> 404", async () => {
  const event = await createEvent(10);
  const { status } = await api(`/events/${event.id}/registrations`, {
    method: "POST",
    token: admin.token,
    body: { userId: "00000000-0000-0000-0000-000000000000" },
  });
  assert.equal(status, 404);
});

test("admin : s'inscrit lui-même sans corps de requête -> 201", async () => {
  const event = await createEvent(10);
  const { status, data } = await api(`/events/${event.id}/registrations`, {
    method: "POST",
    token: admin.token,
  });
  assert.equal(status, 201);
  assert.equal(data.userId, admin.user.id);
});

test("admin : ne peut pas modifier son propre rôle", async () => {
  const { status } = await api(`/users/${admin.user.id}`, {
    method: "PATCH",
    token: admin.token,
    body: { role: "USER" },
  });
  assert.equal(status, 422);
  const me = await api("/auth/me", { token: admin.token });
  assert.equal(me.data.role, "ADMIN");
});
