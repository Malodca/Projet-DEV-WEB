import { Model, DataTypes } from "sequelize";
import connection from "./db.js";

class Event extends Model {}

Event.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        title: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                len: { args: [3, 120], msg: "Le titre doit faire entre 3 et 120 caractères" },
            },
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false,
            defaultValue: "",
        },
        startDate: {
            type: DataTypes.DATE,
            allowNull: false,
            validate: {
                isDate: { msg: "Date de début invalide" },
            },
        },
        endDate: {
            type: DataTypes.DATE,
            allowNull: false,
            validate: {
                isDate: { msg: "Date de fin invalide" },
            },
        },
        capacity: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                isInt: { msg: "La capacité doit être un nombre entier" },
                min: { args: [1], msg: "La capacité doit être d'au moins 1" },
                max: { args: [100000], msg: "La capacité ne peut pas dépasser 100 000" },
            },
        },
        status: {
            type: DataTypes.ENUM("DRAFT", "PUBLISHED", "CANCELLED"),
            allowNull: false,
            defaultValue: "DRAFT",
            validate: {
                isIn: { args: [["DRAFT", "PUBLISHED", "CANCELLED"]], msg: "Statut invalide" },
            },
        },
    },
    {
        sequelize: connection,
        modelName: "Event",
        validate: {
            checkDates() {
                if (
                    this.startDate &&
                    this.endDate &&
                    new Date(this.endDate) <= new Date(this.startDate)
                ) {
                    throw new Error("La date de fin doit être après la date de début");
                }
            },
        },
    },
);

export default Event;
