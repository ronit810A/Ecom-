const validator = require("validator");

const clean = value => typeof value === "string" ? value.trim() : "";

function validPassword(value) {
    return typeof value === "string" && [...value].length >= 8 &&
        Buffer.byteLength(value) <= 72 && !value.includes("\0") && value.trim().length > 0;
}

function accountFields(input) {
    const fullName = clean(input.fullName);
    const username = clean(input.username);
    const email = clean(input.email).toLowerCase();
    if (!fullName || fullName.length > 100 || /\p{Cc}/u.test(fullName))
        return { error: "Enter a valid full name (up to 100 characters)." };
    if (email.length > 254 || !validator.isEmail(email, { allow_utf8_local_part: false }))
        return { error: "Enter a valid email address." };
    if (!/^(?=.*[A-Za-z])[A-Za-z0-9_.-]{3,50}$/.test(username))
        return { error: "Use 3–50 letters, numbers, dots, underscores or hyphens, including a letter." };
    if (!validPassword(input.password))
        return { error: "Use at least 8 characters and at most 72 bytes for the password." };
    if (input.password !== input.confirmPassword)
        return { error: "Passwords must match." };
    return { fullName, email, username };
}

module.exports = { accountFields, clean, validPassword };
