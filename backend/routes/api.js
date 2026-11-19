import { Router } from "express";

const router = new Router();

router.get("/health", (req, res) => {
    res.json({ status: "ok" });
});

export default router;
