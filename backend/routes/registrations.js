import { Router } from "express";
import { Event, Category, Venue, Registration, User } from "../models/index.js";
import { checkAuth } from "../middlewares/check-auth.js";
import { getListOptions, toPage } from "../utils/pagination.js";

const router = new Router();

const eventInclude = {
    model: Event,
    as: "event",
    attributes: ["id", "title", "startDate", "endDate", "status"],
    include: [
        { model: Category, as: "category", attributes: ["id", "name", "color"] },
        { model: Venue, as: "venue", attributes: ["id", "name", "city"] },
    ],
};
const userInclude = { model: User, as: "user", attributes: ["id", "username", "email"] };

function isAdmin(user) {
    return user.role === "ADMIN";
}

async function findRegistration(id, user) {
    const registration = await Registration.findByPk(id, { include: [eventInclude, userInclude] });
    if (!registration) return null;
    if (!isAdmin(user) && registration.userId !== user.id) return null;
    return registration;
}

router.get("/", checkAuth, async (req, res) => {
    const { page, itemsPerPage, options } = getListOptions(req.query, {
        sortFields: ["createdAt"],
        defaultSort: "-createdAt",
    });

    const where = {};
    if (!isAdmin(req.user) || req.query.mine === "true") {
        where.userId = req.user.id;
    } else if (req.query.userId) {
        where.userId = req.query.userId;
    }
    if (req.query.eventId) where.eventId = req.query.eventId;

    const result = await Registration.findAndCountAll({
        ...options,
        where,
        include: isAdmin(req.user) ? [eventInclude, userInclude] : [eventInclude],
    });
    res.json(toPage(result, page, itemsPerPage));
});

router.get("/:id", checkAuth, async (req, res) => {
    const registration = await findRegistration(req.params.id, req.user);
    if (!registration) return res.status(404).json({ message: "Inscription introuvable" });
    res.json(registration);
});

router.delete("/:id", checkAuth, async (req, res) => {
    const registration = await findRegistration(req.params.id, req.user);
    if (!registration) return res.status(404).json({ message: "Inscription introuvable" });

    if (!isAdmin(req.user) && new Date(registration.event.startDate) <= new Date()) {
        return res
            .status(409)
            .json({ message: "Impossible d'annuler : l'événement a déjà commencé" });
    }

    await registration.destroy();
    res.sendStatus(204);
});

export default router;
