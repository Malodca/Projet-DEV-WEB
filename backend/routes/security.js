import { Router } from "express";
import { Op } from "sequelize";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
import { checkAuth } from "../middlewares/check-auth.js";
import { loginLimiter, registerLimiter } from "../middlewares/rate-limit.js";
import pick from "../utils/pick.js";

const router = new Router();

function createToken(user) {
  return jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    subject: user.id,
    expiresIn: "8h",
  });
}

router.post("/register", registerLimiter, async (req, res) => {
  const data = pick(req.body, ["username", "email", "password"]);
  const user = await User.create({ ...data, role: "USER" });
  res.status(201).json({ token: createToken(user), user });
});

router.post("/login", loginLimiter, async (req, res) => {
  const { login, password } = req.body || {};
  if (typeof login !== "string" || typeof password !== "string") {
    return res.status(401).json({ message: "Identifiant ou mot de passe incorrect" });
  }
  const user = await User.findOne({
    where: { [Op.or]: [{ username: login }, { email: login.trim().toLowerCase() }] },
  });
  if (!user || !(await user.checkPassword(password))) {
    return res.status(401).json({ message: "Identifiant ou mot de passe incorrect" });
  }
  res.json({ token: createToken(user), user });
});

router.get("/me", checkAuth, (req, res) => {
  res.json(req.user);
});

export default router;