// Limiteur de requêtes simple, en mémoire (suffisant pour un seul serveur).
// Protège contre le brute-force du mot de passe et la création de comptes en masse.

export function rateLimit({ windowMs, max, key = (req) => req.ip, onlyFailures = false, message }) {
    const hits = new Map(); // clé -> { count, resetAt }

    // Nettoyage périodique pour ne pas garder les vieilles entrées en mémoire
    setInterval(() => {
        const now = Date.now();
        for (const [k, entry] of hits) if (entry.resetAt <= now) hits.delete(k);
    }, windowMs).unref();

    return (req, res, next) => {
        const k = key(req);
        const now = Date.now();
        let entry = hits.get(k);
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            hits.set(k, entry);
        }

        if (entry.count >= max) {
            res.set("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
            return res.status(429).json({ message });
        }

        if (onlyFailures) {
            // On ne compte que les réponses en échec (ex. mauvais mot de passe)
            res.on("finish", () => {
                if (res.statusCode >= 400) entry.count++;
            });
        } else {
            entry.count++;
        }
        next();
    };
}

const minutes = (n) => n * 60 * 1000;

// 10 échecs de connexion max par IP et par login sur 15 minutes
export const loginLimiter = rateLimit({
    windowMs: minutes(15),
    max: Number(process.env.RATE_LIMIT_LOGIN) || 10,
    onlyFailures: true,
    key: (req) => `${req.ip}|${String(req.body?.login ?? "").toLowerCase()}`,
    message: "Trop de tentatives de connexion, réessayez dans quelques minutes",
});

// 20 créations de compte max par IP sur 15 minutes
export const registerLimiter = rateLimit({
    windowMs: minutes(15),
    max: Number(process.env.RATE_LIMIT_REGISTER) || 20,
    message: "Trop de comptes créés depuis cette adresse, réessayez plus tard",
});
