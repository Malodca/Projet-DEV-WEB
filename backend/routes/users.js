import { Router } from "express";
import { User } from "../models/index.js";
import { checkAuth, checkAdmin } from "../middlewares/check-auth.js";
import { getListOptions, toPage } from "../utils/pagination.js";
import pick from "../utils/pick.js";

const router = new Router();

function isAdmin(user) {
    return user.role === "ADMIN";
}

router.get("/", checkAuth, checkAdmin, async (req, res) => {
    const { page, itemsPerPage, options } = getListOptions(req.query, {
        sortFields: ["username", "email", "role", "createdAt"],
        searchFields: ["username", "email"],
        defaultSort: "username",
    });
    if (["USER", "ADMIN"].includes(req.query.role)) {
        options.where.role = req.query.role;
    }

    const result = await User.findAndCountAll(options);
    res.json(toPage(result, page, itemsPerPage));
});

// AJOUT : création d'un utilisateur par un admin
router.post("/", checkAuth, checkAdmin, async (req, res) => {
    const data = pick(req.body, ["username", "email", "password", "role"]);
    const user = await User.create(data);
    res.status(201).json(user);
});

router.get("/:id", checkAuth, async (req, res) => {
    if (!isAdmin(req.user) && req.params.id !== req.user.id) {
        return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });
    res.json(user);
});

router.patch("/:id", checkAuth, async (req, res) => {
    if (!isAdmin(req.user) && req.params.id !== req.user.id) {
        return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

    const isMe = user.id === req.user.id;
    const allowedFields = isAdmin(req.user)
        ? ["username", "email", "password", "role"]
        : ["username", "email", "password"];
    const data = pick(req.body, allowedFields);

    if (isMe && data.password !== undefined) {
        const valid = await user.checkPassword(req.body.currentPassword);
        if (!valid) {
            return res.status(422).json({
                message: "Données invalides",
                errors: { currentPassword: ["Mot de passe actuel incorrect"] },
            });
        }
    }

    if (isMe && data.role !== undefined && data.role !== user.role) {
        return res.status(422).json({
            message: "Données invalides",
            errors: { role: ["Vous ne pouvez pas changer votre propre rôle"] },
        });
    }

    await user.update(data);
    res.json(user);
});

router.delete("/:id", checkAuth, checkAdmin, async (req, res) => {
    if (req.params.id === req.user.id) {
        return res
            .status(409)
            .json({ message: "Vous ne pouvez pas supprimer votre propre compte" });
    }

    const nbDeleted = await User.destroy({ where: { id: req.params.id } });
    if (!nbDeleted) return res.status(404).json({ message: "Utilisateur introuvable" });
    res.sendStatus(204);
});

export default router;