import { Model, DataTypes } from "sequelize";
import connection from "./db.js";

class Category extends Model {}

Category.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            validate: {
                len: { args: [2, 50], msg: "Le nom doit faire entre 2 et 50 caractères" },
            },
        },
        color: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: "#4f46e5",
            validate: {
                is: { args: /^#[0-9a-fA-F]{6}$/, msg: "La couleur doit être au format #RRGGBB" },
            },
        },
    },
    {
        sequelize: connection,
        modelName: "Category",
    },
);

export default Category;
