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
    const isAdmin = req.user.role === "ADMIN"; // AJOUT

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
        // MODIFIÉ : un admin peut inscrire quelqu'un après le début de l'événement
        if (!isAdmin && new Date(event.startDate) <= new Date()) {
            return [409, { message: "Cet événement a déjà commencé" }];
        }

        // AJOUT : un admin peut inscrire un autre utilisateur via userId dans le body
        let userId = req.user.id;
        if (isAdmin && req.body.userId) {
            const target = await User.findByPk(req.body.userId, { transaction });
            if (!target) {
                return [404, { message: "Utilisateur introuvable" }];
            }
            userId = target.id;
        }
        const isSelf = userId === req.user.id; // AJOUT

        // MODIFIÉ : userId au lieu de req.user.id
        const alreadyRegistered = await Registration.findOne({
            where: { eventId: event.id, userId },
            transaction,
        });
        if (alreadyRegistered) {
            // MODIFIÉ : message adapté quand l'admin inscrit quelqu'un d'autre
            return [
                409,
                {
                    message: isSelf
                        ? "Vous êtes déjà inscrit à cet événement"
                        : "Cet utilisateur est déjà inscrit à cet événement",
                },
            ];
        }

        const registered = await Registration.count({
            where: { eventId: event.id },
            transaction,
        });
        if (registered >= event.capacity) {
            return [409, { message: "Cet événement est complet" }];
        }

        // MODIFIÉ : userId au lieu de req.user.id
        const registration = await Registration.create(
            { eventId: event.id, userId },
            { transaction },
        );
        return [201, registration];
    });

    res.status(status).json(body);
});

export default router;