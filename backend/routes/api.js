import { Router } from "express";
import securityRouter from "./security.js";
import categoryRouter from "./categories.js";
import venueRouter from "./venues.js";
import userRouter from "./users.js";
import eventRouter from "./events.js";
import eventRegistrationRouter from "./event-registrations.js";
const router = new Router();
router.get("/health", (req, res) => {
    res.json({ status: "ok" });
});
router.use("/auth", securityRouter);
router.use("/categories", categoryRouter);
router.use("/venues", venueRouter);
router.use("/users", userRouter);
router.use("/events", eventRouter);
router.use("/events/:eventId/registrations", eventRegistrationRouter);
export default router;