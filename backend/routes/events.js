import { Router } from "express";
import { Op, fn, col } from "sequelize";
import { Event, Category, Venue, Registration } from "../models/index.js";
import { checkAuth, checkAuthOptional, checkAdmin } from "../middlewares/check-auth.js";
import { getListOptions, toPage } from "../utils/pagination.js";
import pick from "../utils/pick.js";

const router = new Router();
const fields = [
    "title",
    "description",
    "startDate",
    "endDate",
    "capacity",
    "status",
    "categoryId",
    "venueId",
];
const include = [
    { model: Category, as: "category" },
    { model: Venue, as: "venue" },
];

function isAdmin(user) {
    return user && user.role === "ADMIN";
}

async function addRegistrationInfos(events, user) {
    const ids = events.map((event) => event.id);

    const counts = await Registration.findAll({
        attributes: ["eventId", [fn("COUNT", col("id")), "count"]],
        where: { eventId: ids },
        group: ["eventId"],
        raw: true,
    });

    let myRegistrations = [];
    if (user) {
        myRegistrations = await Registration.findAll({ where: { eventId: ids, userId: user.id } });
    }

    return events.map((event) => {
        const data = event.toJSON();
        const count = counts.find((item) => item.eventId === event.id);
        const mine = myRegistrations.find((item) => item.eventId === event.id);

        data.registeredCount = count ? Number(count.count) : 0;
        data.remainingPlaces = Math.max(event.capacity - data.registeredCount, 0);
        data.myRegistrationId = mine ? mine.id : null;

        if (!isAdmin(user)) delete data.createdById;
        return data;
    });
}

router.get("/", checkAuthOptional, async (req, res) => {
    const { page, itemsPerPage, options } = getListOptions(req.query, {
        sortFields: ["title", "startDate", "capacity", "createdAt"],
        searchFields: ["title", "description"],
        defaultSort: "startDate",
    });

    if (!isAdmin(req.user)) {
        options.where.status = "PUBLISHED";
    } else if (["DRAFT", "PUBLISHED", "CANCELLED"].includes(req.query.status)) {
        options.where.status = req.query.status;
    }

    if (req.query.categoryId) options.where.categoryId = req.query.categoryId;
    if (req.query.venueId) options.where.venueId = req.query.venueId;
    if (req.query.upcoming === "true") options.where.startDate = { [Op.gte]: new Date() };

    const result = await Event.findAndCountAll({ ...options, include, distinct: true });
    result.rows = await addRegistrationInfos(result.rows, req.user);
    res.json(toPage(result, page, itemsPerPage));
});

router.get("/:id", checkAuthOptional, async (req, res) => {
    const event = await Event.findByPk(req.params.id, { include });
    if (!event || (!isAdmin(req.user) && event.status !== "PUBLISHED")) {
        return res.status(404).json({ message: "Événement introuvable" });
    }

    const [data] = await addRegistrationInfos([event], req.user);
    res.json(data);
});

// Un événement ne peut pas accueillir plus de monde que la salle
async function checkVenueCapacity(capacity, venueId) {
    if (!venueId || capacity === undefined || capacity === null) return null;
    const venue = await Venue.findByPk(venueId);
    if (!venue) {
        return { message: "Données invalides", errors: { venueId: ["Lieu introuvable"] } };
    }
    if (Number(capacity) > venue.capacity) {
        return {
            message: "Données invalides",
            errors: { capacity: [`Le lieu ne peut accueillir que ${venue.capacity} personnes`] },
        };
    }
    return null;
}

router.post("/", checkAuth, checkAdmin, async (req, res) => {
    const data = pick(req.body, fields);
    const venueError = await checkVenueCapacity(data.capacity, data.venueId);
    if (venueError) return res.status(422).json(venueError);

    const event = await Event.create({ ...data, createdById: req.user.id });
    await event.reload({ include });

    const [result] = await addRegistrationInfos([event], req.user);
    res.status(201).json(result);
});

router.patch("/:id", checkAuth, checkAdmin, async (req, res) => {
    const event = await Event.findByPk(req.params.id);
    if (!event) return res.status(404).json({ message: "Événement introuvable" });

    const data = pick(req.body, fields);
    const venueError = await checkVenueCapacity(
        data.capacity ?? event.capacity,
        data.venueId !== undefined ? data.venueId : event.venueId,
    );
    if (venueError) return res.status(422).json(venueError);

    if (data.capacity !== undefined) {
        const registered = await Registration.count({ where: { eventId: event.id } });
        if (Number(data.capacity) < registered) {
            return res.status(422).json({
                message: "Données invalides",
                errors: { capacity: [`Il y a déjà ${registered} inscrits`] },
            });
        }
    }

    await event.update(data);
    await event.reload({ include });

    const [result] = await addRegistrationInfos([event], req.user);
    res.json(result);
});

router.delete("/:id", checkAuth, checkAdmin, async (req, res) => {
    const nbDeleted = await Event.destroy({ where: { id: req.params.id } });
    if (!nbDeleted) return res.status(404).json({ message: "Événement introuvable" });
    res.sendStatus(204);
});

export default router;
