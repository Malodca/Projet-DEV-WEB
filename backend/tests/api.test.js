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
