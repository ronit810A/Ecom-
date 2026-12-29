const { createInterface } = require("node:readline/promises");
const { Writable } = require("node:stream");
const bcrypt = require("bcrypt");
const db = require("../config/db");
const { validPassword } = require("../auth/validation");

async function resetPassword(id, username, hash) {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [result] = await connection.execute(
            `UPDATE users SET password_hash = ?
             WHERE id = ? AND username = ? AND role = 'admin' AND is_active = 1`,
            [hash, id, username]);
        if (result.affectedRows !== 1) throw new Error("Account changed");
        await connection.execute("DELETE FROM user_sessions WHERE user_id = ?", [id]);
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

function stop(message) {
    console.error(message);
    process.exitCode = 1;
}

async function main() {
    if (!process.stdin.isTTY || !process.stdout.isTTY)
        return stop("Use an interactive terminal.");
    const { DB_HOST: host, DB_NAME: database, DB_PORT: port = "3306" } = process.env;
    if (!/^[a-zA-Z0-9._:-]+$/.test(host || "") || !database || /\p{Cc}/u.test(database)
        || !/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)
        return stop("Check DB_HOST, DB_PORT and DB_NAME.");

    console.log(`Host: ${host}  Port: ${port}\nDatabase: ${database}`);
    let hidden = false;
    const output = new Writable({
        write(chunk, encoding, done) {
            if (!hidden) process.stdout.write(chunk);
            done();
        }
    });
    const rl = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
    const controller = new AbortController();
    rl.on("SIGINT", () => rl.close());
    rl.on("close", () => controller.abort());
    const ask = label => rl.question(label, { signal: controller.signal });
    async function secret(label) {
        hidden = true;
        process.stdout.write(label);
        try {
            return await ask("");
        } finally {
            process.stdout.write("\n");
        }
    }

    try {
        if (await ask("Type YES to use this database: ") !== "YES")
            return stop("Cancelled.");
        const username = (await ask("Existing admin username: ")).trim();
        const [rows] = await db.execute(
            `SELECT CAST(id AS CHAR) AS id, username FROM users
             WHERE username = ? AND role = 'admin' AND is_active = 1`, [username]);
        if (rows.length !== 1) return stop("No matching active admin.");
        const admin = rows[0];
        const password = await secret("New password (hidden): ");
        if (!validPassword(password))
            return stop("Use at least 8 characters, at most 72 bytes, no NUL and some non-whitespace.");
        if (password !== await secret("Confirm password (hidden): "))
            return stop("Passwords do not match.");
        hidden = false;
        console.log(`Reset password and revoke all sessions for ${JSON.stringify(admin.username)} on ${host}/${database}?`);
        if (await ask("Type RESET to confirm: ") !== "RESET")
            return stop("Cancelled.");
        const hash = await bcrypt.hash(password, 12);
        controller.signal.throwIfAborted();
        await resetPassword(admin.id, admin.username, hash);
        console.log("Admin password updated and existing sessions revoked.");
    } finally {
        rl.close();
    }
}

if (require.main === module) {
    main().finally(() => db.end()).catch(() => {
        stop("Reset interrupted or failed. Verify the account before retrying.");
    });
}
