import { connection } from "./models/index.js";

connection
    .sync({ alter: true })
    .then(() => console.log("Database synced"))
    .then(() => connection.close());
