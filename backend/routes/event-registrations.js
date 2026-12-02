import { Router } from "express";
import { connection, Event, Registration, User } from "../models/index.js";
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
    // Transaction + verrou sur la ligne de l'événement : deux inscriptions simultanées
    // ne peuvent plus lire le même nombre d'inscrits et dépasser la capacité.
    const [status, body] = await connection.transaction(async (transaction) => {
        const event = await Event.findByPk(req.params.eventId, {
            transaction,
            lock: transaction.LOCK.UPDATE,
        });
        if (!event || event.status === "DRAFT") {
            return [404, { message: "Événement introuvable" }];
        }
        if (event.status === "CANCELLED") {
            return [409, { message: "Cet événement est annulé" }];
        }
        if (new Date(event.startDate) <= new Date()) {
            return [409, { message: "Cet événement a déjà commencé" }];
        }

        const alreadyRegistered = await Registration.findOne({
            where: { eventId: event.id, userId: req.user.id },
            transaction,
        });
        if (alreadyRegistered) {
            return [409, { message: "Vous êtes déjà inscrit à cet événement" }];
        }

        const registered = await Registration.count({
            where: { eventId: event.id },
            transaction,
        });
        if (registered >= event.capacity) {
            return [409, { message: "Cet événement est complet" }];
        }

        const registration = await Registration.create(
            { eventId: event.id, userId: req.user.id },
            { transaction },
        );
        return [201, registration];
    });

    res.status(status).json(body);
});

export default router;
