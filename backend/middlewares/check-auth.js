import jwt from "jsonwebtoken";
import User from "../models/user.js";

async function getUserFromToken(req) {
    const { authorization } = req.headers;
    if (!authorization) return null;

    const [type, token] = authorization.split(" ");
    if (type !== "Bearer" || !token) return null;

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
        return await User.findByPk(payload.sub);
    } catch (error) {
        return null;
    }
}

export async function checkAuth(req, res, next) {
    const user = await getUserFromToken(req);
    if (!user) return res.status(401).json({ message: "Vous devez être connecté" });

    req.user = user;
    next();
}

export async function checkAuthOptional(req, res, next) {
    req.user = await getUserFromToken(req);
    next();
}

export function checkAdmin(req, res, next) {
    if (!req.user || req.user.role !== "ADMIN") {
        return res.status(403).json({ message: "Accès réservé aux administrateurs" });
    }
    next();
}
