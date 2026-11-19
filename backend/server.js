import express from "express";
import cors from "cors";
import apiRouter from "./routes/api.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api", apiRouter);

const port = process.env.PORT || 3000;

app.listen(port, () => console.log(`Server listening on port ${port}`));
