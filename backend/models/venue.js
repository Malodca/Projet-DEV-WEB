import { Model, DataTypes } from "sequelize";
import connection from "./db.js";

class Venue extends Model {}

Venue.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                len: { args: [2, 100], msg: "Le nom doit faire entre 2 et 100 caractères" },
            },
        },
        address: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                notEmpty: { msg: "L'adresse est obligatoire" },
            },
        },
        city: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                notEmpty: { msg: "La ville est obligatoire" },
            },
        },
        capacity: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                isInt: { msg: "La capacité doit être un nombre entier" },
                min: { args: [1], msg: "La capacité doit être d'au moins 1" },
            },
        },
    },
    {
        sequelize: connection,
        modelName: "Venue",
    },
);

export default Venue;
