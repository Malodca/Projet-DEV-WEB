import { Model, DataTypes } from "sequelize";
import bcrypt from "bcryptjs";
import connection from "./db.js";

class User extends Model {
    checkPassword(password) {
        return bcrypt.compare(password || "", this.password);
    }

    toJSON() {
        const data = { ...this.get() };
        delete data.password;
        return data;
    }
}

User.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        username: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            validate: {
                len: {
                    args: [3, 32],
                    msg: "Le nom d'utilisateur doit faire entre 3 et 32 caractères",
                },
                // Pas de <, >, guillemets, espaces... : bloque les pseudos du type <script>
                is: {
                    args: /^[a-zA-Z0-9_.-]+$/,
                    msg: "Le nom d'utilisateur ne peut contenir que lettres, chiffres, _ . et -",
                },
            },
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            // Stocké en minuscules : "Alice@x.fr" et "alice@x.fr" = même compte
            set(value) {
                this.setDataValue(
                    "email",
                    typeof value === "string" ? value.trim().toLowerCase() : value,
                );
            },
            validate: {
                isEmail: { msg: "Email invalide" },
            },
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                isValidPassword(value) {
                    if (typeof value !== "string") {
                        throw new Error("Le mot de passe doit être une chaîne de caractères");
                    }
                    if (value.length < 8) {
                        throw new Error("Le mot de passe doit faire au moins 8 caractères");
                    }
                    // bcrypt ignore tout ce qui dépasse 72 octets
                    if (Buffer.byteLength(value, "utf8") > 72) {
                        throw new Error("Le mot de passe doit faire au plus 72 caractères");
                    }
                },
            },
        },
        role: {
            type: DataTypes.ENUM("USER", "ADMIN"),
            allowNull: false,
            defaultValue: "USER",
            validate: {
                isIn: { args: [["USER", "ADMIN"]], msg: "Rôle invalide" },
            },
        },
    },
    {
        sequelize: connection,
        modelName: "User",
    },
);

async function hashPassword(user) {
    user.password = await bcrypt.hash(user.password, await bcrypt.genSalt());
}

User.addHook("beforeCreate", hashPassword);

User.addHook("beforeUpdate", async (user) => {
    if (user.changed("password")) {
        await hashPassword(user);
    }
});

export default User;
