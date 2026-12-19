const express = require("express");
const bcrypt = require("bcrypt");
const { rateLimit } = require("express-rate-limit");
const db = require("../config/db");
const { accountFields, validPassword, clean } = require("../auth/validation");
const { cookie, sessionName, csrfName, random, digest, sessionHash,
    requireAuth, issueCsrf } = require("../auth/security");

const router = express.Router();
const limit = count => rateLimit({
    windowMs: 15 * 60 * 1000, limit: count, standardHeaders: true, legacyHeaders: false,
    message: { message: "Too many attempts. Please try again later." }
});
const loginLimit = limit(10);
const dummyHash = bcrypt.hashSync(random(), 12);

router.get("/csrf", limit(120), issueCsrf);
router.get("/me", requireAuth, (req, res) => res.json({ user: req.user }));

router.post("/register", limit(5), async (req, res) => {
    const input = req.body || {};
    const fields = accountFields(input);
    if (fields.error || input.consent !== true || Object.hasOwn(input, "role")) {
        return res.status(400).json({ message: fields.error || "Invalid registration or missing consent." });
    }
    const hash = await bcrypt.hash(input.password, 12);
    try {
        await db.execute(
            `INSERT INTO users (full_name, email, username, password_hash, role, terms_accepted_at)
             VALUES (?, ?, ?, ?, 'customer', UTC_TIMESTAMP())`,
            [fields.fullName, fields.email, fields.username, hash]);
    } catch (error) {
        if (error.code !== "ER_DUP_ENTRY") throw error;
        return res.status(409).json({ message: "Email or username is already in use." });
    }
    res.status(201).json({ message: "Account created. Please sign in." });
});

function login(role) {
    return async (req, res) => {
        const input = req.body || {};
        const identifier = clean(input.identifier);
        const deny = () => res.status(401).json({ message: "Invalid email, username or password." });
        if (!identifier || identifier.length > 254 || !validPassword(input.password)) return deny();
        const [rows] = await db.execute(
            `SELECT id, full_name AS fullName, email, username, role, password_hash
             FROM users WHERE (email = ? OR username = ?) AND role = ? AND is_active = 1`,
            [identifier, identifier, role]);
        const match = await bcrypt.compare(input.password, rows[0]?.password_hash || dummyHash);
        if (!match || !rows.length) return deny();
        const { id, fullName, email, username } = rows[0];
        const remember = role === "customer" && input.remember === true;
        const seconds = role === "admin" ? 28800 : remember ? 2592000 : 86400;
        const token = random();
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();
            // Serialize session creation with account deactivation.
            const [active] = await connection.execute(
                "SELECT id FROM users WHERE id = ? AND role = ? AND is_active = 1 FOR UPDATE", [id, role]);
            if (!active.length) {
                await connection.rollback();
                return deny();
            }
            await connection.execute("DELETE FROM user_sessions WHERE token_hash = ?", [sessionHash(req)]);
            await connection.execute(
                `INSERT INTO user_sessions (user_id, token_hash, remember_me, expires_at, created_at, last_used_at)
                 VALUES (?, ?, ?, TIMESTAMPADD(SECOND, ?, UTC_TIMESTAMP()), UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
                [id, digest(token), Number(remember), seconds]);
            await connection.execute("UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [id]);
            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
        res.clearCookie(csrfName, cookie);
        res.cookie(sessionName, token, remember ? { ...cookie, maxAge: seconds * 1000 } : cookie);
        res.json({ user: { id, fullName, email, username, role } });
    };
}

router.post("/login", loginLimit, login("customer"));
router.post("/admin/login", loginLimit, login("admin"));
router.post("/logout", async (req, res) => {
    await db.execute("DELETE FROM user_sessions WHERE token_hash = ?", [sessionHash(req)]);
    res.clearCookie(sessionName, cookie);
    res.clearCookie(csrfName, cookie);
    res.sendStatus(204);
});

module.exports = router;
