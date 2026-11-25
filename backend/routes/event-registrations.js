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
    const event = await Event.findByPk(req.params.eventId);
    if (!event || event.status === "DRAFT") {
        return res.status(404).json({ message: "Événement introuvable" });
    }
    if (event.status === "CANCELLED") {
        return res.status(409).json({ message: "Cet événement est annulé" });
    }
    if (new Date(event.startDate) <= new Date()) {
        return res.status(409).json({ message: "Cet événement a déjà commencé" });
    }

    const alreadyRegistered = await Registration.findOne({
        where: { eventId: event.id, userId: req.user.id },
    });
    if (alreadyRegistered) {
        return res.status(409).json({ message: "Vous êtes déjà inscrit à cet événement" });
    }

    const registered = await Registration.count({ where: { eventId: event.id } });
    if (registered >= event.capacity) {
        return res.status(409).json({ message: "Cet événement est complet" });
    }

    const registration = await Registration.create({ eventId: event.id, userId: req.user.id });
    res.status(201).json(registration);
});

export default router;
