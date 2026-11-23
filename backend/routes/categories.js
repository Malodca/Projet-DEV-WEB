import { Router } from "express";
import { Category } from "../models/index.js";
import { checkAuth, checkAdmin } from "../middlewares/check-auth.js";
import { getListOptions, toPage } from "../utils/pagination.js";
import pick from "../utils/pick.js";

const router = new Router();
const fields = ["name", "color"];

router.get("/", async (req, res) => {
  const { page, itemsPerPage, options } = getListOptions(req.query, {
    sortFields: ["name", "createdAt"],
    searchFields: ["name"],
    defaultSort: "name",
  });
  const result = await Category.findAndCountAll(options);
  res.json(toPage(result, page, itemsPerPage));
});

router.get("/:id", async (req, res) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) return res.status(404).json({ message: "Catégorie introuvable" });
  res.json(category);
});

router.post("/", checkAuth, checkAdmin, async (req, res) => {
  const category = await Category.create(pick(req.body, fields));
  res.status(201).json(category);
});

router.patch("/:id", checkAuth, checkAdmin, async (req, res) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) return res.status(404).json({ message: "Catégorie introuvable" });
  await category.update(pick(req.body, fields));
  res.json(category);
});

router.delete("/:id", checkAuth, checkAdmin, async (req, res) => {
  const nbDeleted = await Category.destroy({ where: { id: req.params.id } });
  if (!nbDeleted) return res.status(404).json({ message: "Catégorie introuvable" });
  res.sendStatus(204);
});

export default router;