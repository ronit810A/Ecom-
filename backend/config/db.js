const mysql = require("mysql2");

require("dotenv").config({
    path: require("node:path").join(__dirname, "../.env"),
    quiet: true
});

const useSSL =
    process.env.DB_SSL === "true" ||
    process.env.NODE_ENV === "production";

const db = mysql.createPool({
    connectionLimit: 10,
    waitForConnections: true,
    queueLimit: 50,
    connectTimeout: 10000,
    enableKeepAlive: true,

    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 3306),
    serverPublicKey: useSSL ? undefined : process.env.DB_SERVER_PUBLIC_KEY,

    ...(useSSL && {
        ssl: {
            rejectUnauthorized: true,
            verifyIdentity: true
        }
    })
});

module.exports = db.promise();
