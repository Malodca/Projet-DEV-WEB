import { Model, DataTypes } from "sequelize";
import connection from "./db.js";

class Registration extends Model {}

Registration.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
    },
    {
        sequelize: connection,
        modelName: "Registration",
        indexes: [{ unique: true, fields: ["userId", "eventId"] }],
    },
);

export default Registration;
