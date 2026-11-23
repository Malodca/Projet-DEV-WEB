import { Router } from "express";
import { Venue } from "../models/index.js";
import { checkAuth, checkAdmin } from "../middlewares/check-auth.js";
import { getListOptions, toPage } from "../utils/pagination.js";
import pick from "../utils/pick.js";

const router = new Router();
const fields = ["name", "address", "city", "capacity"];

router.get("/", async (req, res) => {
  const { page, itemsPerPage, options } = getListOptions(req.query, {
    sortFields: ["name", "city", "capacity", "createdAt"],
    searchFields: ["name", "city", "address"],
    defaultSort: "name",
  });
  const result = await Venue.findAndCountAll(options);
  res.json(toPage(result, page, itemsPerPage));
});

router.get("/:id", async (req, res) => {
  const venue = await Venue.findByPk(req.params.id);
  if (!venue) return res.status(404).json({ message: "Lieu introuvable" });
  res.json(venue);
});

router.post("/", checkAuth, checkAdmin, async (req, res) => {
  const venue = await Venue.create(pick(req.body, fields));
  res.status(201).json(venue);
});

router.patch("/:id", checkAuth, checkAdmin, async (req, res) => {
  const venue = await Venue.findByPk(req.params.id);
  if (!venue) return res.status(404).json({ message: "Lieu introuvable" });
  await venue.update(pick(req.body, fields));
  res.json(venue);
});

router.delete("/:id", checkAuth, checkAdmin, async (req, res) => {
  const nbDeleted = await Venue.destroy({ where: { id: req.params.id } });
  if (!nbDeleted) return res.status(404).json({ message: "Lieu introuvable" });
  res.sendStatus(204);
});

export default router;