import connection from "./db.js";
import User from "./user.js";
import Category from "./category.js";
import Venue from "./venue.js";
import Event from "./event.js";
import Registration from "./registration.js";

Category.hasMany(Event, { foreignKey: "categoryId" });
Event.belongsTo(Category, { as: "category", foreignKey: "categoryId", onDelete: "SET NULL" });

Venue.hasMany(Event, { foreignKey: "venueId" });
Event.belongsTo(Venue, { as: "venue", foreignKey: "venueId", onDelete: "SET NULL" });

User.hasMany(Event, { foreignKey: "createdById" });
Event.belongsTo(User, { as: "createdBy", foreignKey: "createdById", onDelete: "SET NULL" });

User.hasMany(Registration, {
    foreignKey: { name: "userId", allowNull: false },
    onDelete: "CASCADE",
});
Registration.belongsTo(User, {
    as: "user",
    foreignKey: { name: "userId", allowNull: false },
    onDelete: "CASCADE",
});

Event.hasMany(Registration, {
    foreignKey: { name: "eventId", allowNull: false },
    onDelete: "CASCADE",
});
Registration.belongsTo(Event, {
    as: "event",
    foreignKey: { name: "eventId", allowNull: false },
    onDelete: "CASCADE",
});

export { connection, User, Category, Venue, Event, Registration };
