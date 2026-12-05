import { Router } from "express";
import { Event, Registration, User } from "../models/index.js";
import { checkAuth, checkAdmin } from "../middlewares/check-auth.js";
import { getListOptions, toPage } from "../utils/pagination.js";

const router = new Router({ mergeParams: true });

router.get("/", checkAuth, checkAdmin, async (req, res) => {
    const event = await Event.findByPk(req.params.eventId);
    if (!event) return res.status(404).json({ message: "Événement introuvable" });

    const { page, itemsPerPage, options } = getListOptions(req.query, {
        sortFields: ["createdAt"],
        defaultSort: "-createdAt",
    });

    const result = await Registration.findAndCountAll({
        ...options,
        where: { eventId: event.id },
        include: [{ model: User, as: "user", attributes: ["id", "username", "email"] }],
    });
    res.json(toPage(result, page, itemsPerPage));
});

router.post("/", checkAuth, async (req, res) => {
    const admin = req.user.role === "ADMIN"; // AJOUT

    const event = await Event.findByPk(req.params.eventId);
    if (!event || event.status === "DRAFT") {
        return res.status(404).json({ message: "Événement introuvable" });
    }
    if (event.status === "CANCELLED") {
        return res.status(409).json({ message: "Cet événement est annulé" });
    }
    // MODIFIÉ : un admin peut inscrire quelqu'un après le début de l'événement
    if (!admin && new Date(event.startDate) <= new Date()) {
        return res.status(409).json({ message: "Cet événement a déjà commencé" });
    }

    // AJOUT : un admin peut inscrire un autre utilisateur via userId dans le body
    let userId = req.user.id;
    if (admin && req.body.userId) {
        const target = await User.findByPk(req.body.userId);
        if (!target) return res.status(404).json({ message: "Utilisateur introuvable" });
        userId = target.id;
    }
    const isSelf = userId === req.user.id; // AJOUT

    // MODIFIÉ : userId au lieu de req.user.id
    const alreadyRegistered = await Registration.findOne({
        where: { eventId: event.id, userId },
    });
    if (alreadyRegistered) {
        return res.status(409).json({
            message: isSelf
                ? "Vous êtes déjà inscrit à cet événement"
                : "Cet utilisateur est déjà inscrit à cet événement",
        });
    }

    const registered = await Registration.count({ where: { eventId: event.id } });
    if (registered >= event.capacity) {
        return res.status(409).json({ message: "Cet événement est complet" });
    }

    // MODIFIÉ : userId au lieu de req.user.id
    const registration = await Registration.create({ eventId: event.id, userId });
    res.status(201).json(registration);
});

export default router;