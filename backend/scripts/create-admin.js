const { createInterface } = require("node:readline/promises");
const { Writable } = require("node:stream");
const bcrypt = require("bcrypt");
const db = require("../config/db");
const { accountFields } = require("../auth/validation");

async function createAdmin(input) {
    const fields = accountFields(input);
    if (fields.error) throw new Error(fields.error);
    const hash = await bcrypt.hash(input.password, 12);
    const connection = await db.getConnection();
    try {
        const [[lock]] = await connection.query("SELECT GET_LOCK('ecom.initial_admin', 5) AS acquired");
        if (!lock.acquired) throw new Error("Admin setup busy.");
        const [admins] = await connection.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
        if (admins.length) throw new Error("Initial admin already exists.");
        await connection.execute(
            "INSERT INTO users (full_name, email, username, password_hash, role) VALUES (?, ?, ?, ?, 'admin')",
            [fields.fullName, fields.email, fields.username, hash]);
    } finally {
        try {
            await connection.query("SELECT RELEASE_LOCK('ecom.initial_admin')");
        } finally {
            connection.release();
        }
    }
}

async function promptAdmin() {
    if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error("Use an interactive terminal.");
    let hidden = false;
    const output = new Writable({
        write(chunk, encoding, done) {
            if (!hidden) process.stdout.write(chunk);
            done();
        }
    });
    const rl = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
    rl.on("SIGINT", () => rl.close());
    async function secret(label) {
        process.stdout.write(label);
        hidden = true;
        try {
            return await rl.question("");
        } finally {
            hidden = false;
            process.stdout.write("\n");
        }
    }
    try {
        await createAdmin({
            fullName: await rl.question("Full name: "),
            email: await rl.question("Email: "),
            username: await rl.question("Username: "),
            password: await secret("Password (hidden): "),
            confirmPassword: await secret("Confirm password (hidden): ")
        });
        process.stdout.write("Initial admin created. Sign in at /admin/login.\n");
    } finally {
        rl.close();
    }
}

if (require.main === module) {
    promptAdmin().catch(error => {
        console.error(error.code || error.message);
        process.exitCode = 1;
    }).finally(() => db.end());
}

module.exports = createAdmin;
