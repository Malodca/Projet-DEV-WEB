export function notFound(req, res) {
  res.status(404).json({ message: "Route introuvable" });
}

export function errorHandler(error, req, res, next) {
  if (
    error.name === "SequelizeValidationError" ||
    error.name === "SequelizeUniqueConstraintError"
  ) {
    const errors = {};
    error.errors.forEach((item) => {
      const key = item.path || "global";
      if (!errors[key]) errors[key] = [];
      errors[key].push(
        error.name === "SequelizeUniqueConstraintError" ? "Déjà utilisé" : item.message,
      );
    });
    return res.status(422).json({ message: "Données invalides", errors });
  }
  if (error.name === "SequelizeDatabaseError" && error.parent?.code === "22P02") {
    return res.status(404).json({ message: "Ressource introuvable" });
  }
  if (
    error.name === "SequelizeForeignKeyConstraintError" ||
    error.name === "SequelizeDatabaseError"
  ) {
    return res.status(422).json({ message: "Données invalides" });
  }
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "JSON invalide" });
  }
  console.error(error);
  res.status(500).json({ message: "Erreur serveur" });
}
