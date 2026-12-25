const mysql = require("mysql2/promise");

require("dotenv").config({
    path: require("node:path").join(__dirname, "../.env"),
    quiet: true
});

const env = (prefix) => ({
    host: process.env[prefix + "HOST"],
    port: Number(process.env[prefix + "PORT"] || 3306),
    user: process.env[prefix + "USER"],
    password: process.env[prefix + "PASSWORD"],
    database: process.env[prefix + "NAME"],
    connectTimeout: 10000
});

async function copyAdmin() {
    const live = env("LIVE_DB_");
    if (!live.host || !live.user || !live.database) {
        throw new Error("Set LIVE_DB_HOST, LIVE_DB_PORT, LIVE_DB_USER, LIVE_DB_PASSWORD and LIVE_DB_NAME in backend/.env.");
    }
    if (process.env.LIVE_DB_SSL !== "false") live.ssl = { rejectUnauthorized: true };

    const source = await mysql.createConnection(env("DB_"));
    const target = await mysql.createConnection(live);
    try {
        const [admins] = await source.execute(
            "SELECT full_name, email, username, password_hash FROM users WHERE role = 'admin' AND is_active = 1");
        if (!admins.length) throw new Error("No active admin found in the local database.");

        for (const admin of admins) {
            await target.execute(
                `INSERT INTO users (full_name, email, username, password_hash, role, is_active)
                 VALUES (?, ?, ?, ?, 'admin', 1)
                 ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), password_hash = VALUES(password_hash),
                   role = 'admin', is_active = 1`,
                [admin.full_name, admin.email, admin.username, admin.password_hash]);
            process.stdout.write(`Copied admin ${admin.username} (${admin.email}) to the live database.\n`);
        }
    } finally {
        await source.end();
        await target.end();
    }
}

if (require.main === module) {
    copyAdmin().catch(error => {
        console.error(error.code || error.message);
        process.exitCode = 1;
    });
}

module.exports = copyAdmin;
