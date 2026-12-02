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

app.use(cors());
app.use(express.json());

app.use("/api", apiRouter);

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server listening on port ${port}`));
