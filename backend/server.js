import express from "express";
import cors from "cors";
import apiRouter from "./routes/api.js";
import { notFound, errorHandler } from "./middlewares/error-handler.js";

// Sécurité : sans secret solide, n'importe qui peut forger un token admin.
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32 || secret.startsWith("remplace-moi")) {
  console.error(
    "JWT_SECRET absent, trop court (< 32 caractères) ou encore égal à la valeur d'exemple.\n" +
      "Génère-en un avec : node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"",
  );
  process.exit(1);
}

const app = express();

// Ne pas annoncer "X-Powered-By: Express" (aide un attaquant à cibler les failles connues)
app.disable("x-powered-by");

// En-têtes de sécurité de base
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
  });
  next();
});

// Seul le frontend a le droit d'appeler l'API depuis un navigateur.
// FRONTEND_URL dans le .env (plusieurs URL possibles, séparées par des virgules).
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173,http://localhost:4173")
  .split(",")
  .map((url) => url.trim());
app.use(cors({ origin: allowedOrigins }));

app.use(express.json({ limit: "100kb" }));

app.use("/api", apiRouter);

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 3000;
app.listen(port, (error) => {
  // Express 5 passe l'erreur (ex. port déjà utilisé) au callback au lieu de la lancer
  if (error) {
    console.error(
      error.code === "EADDRINUSE"
        ? `Le port ${port} est déjà utilisé (un autre serveur tourne déjà ?)`
        : error,
    );
    process.exit(1);
  }
  console.log(`Server listening on port ${port}`);
});
