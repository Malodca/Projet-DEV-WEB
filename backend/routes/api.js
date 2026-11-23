import { Router } from "express";
import securityRouter from "./security.js";
import categoryRouter from "./categories.js";
import venueRouter from "./venues.js";
const router = new Router();
router.get("/health", (req, res) => {
    res.json({ status: "ok" });
});
router.use("/auth", securityRouter);
router.use("/categories", categoryRouter);
router.use("/venues", venueRouter);
export default router;