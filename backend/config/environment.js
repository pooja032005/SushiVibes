// ==========================================
// SUSHIVIBES ENVIRONMENT CONFIGURATION
// ==========================================

const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, "../.env"),
    quiet: true
});

const NODE_ENV =
    process.env.NODE_ENV || "development";

const isProduction =
    NODE_ENV === "production";

const PORT =
    Number(process.env.PORT || 5000);

const MONGO_URI =
    process.env.MONGO_URI || "";

const JWT_SECRET =
    process.env.JWT_SECRET || "";

const ALLOWED_ORIGINS = [
    ...new Set(
        (process.env.ALLOWED_ORIGINS || "")
            .split(",")
            .map(origin => origin.trim())
            .filter(Boolean)
    )
];

const TRUST_PROXY =
    Number(process.env.TRUST_PROXY || 0);


// ==========================================
// VALIDATE ENVIRONMENT
// ==========================================

function validateEnvironment() {

    const errors = [];

    if (
        !["development", "production", "test"]
            .includes(NODE_ENV)
    ) {
        errors.push("Invalid NODE_ENV.");
    }

    if (
        !Number.isInteger(PORT) ||
        PORT < 1 ||
        PORT > 65535
    ) {
        errors.push("Invalid server port.");
    }

    if (!MONGO_URI) {
        errors.push("MONGO_URI is required.");
    }

    if (JWT_SECRET.length < 64) {
        errors.push(
            "JWT_SECRET must contain at least 64 characters."
        );
    }

    if (ALLOWED_ORIGINS.length === 0) {
        errors.push(
            "At least one allowed origin is required."
        );
    }

    for (const origin of ALLOWED_ORIGINS) {

        try {

            const url = new URL(origin);

            if (
                !["http:", "https:"].includes(url.protocol) ||
                url.origin !== origin
            ) {
                errors.push(
                    "Invalid origin in ALLOWED_ORIGINS."
                );
            }

            if (
                isProduction &&
                url.protocol !== "https:"
            ) {
                errors.push(
                    "Production origins must use HTTPS."
                );
            }

            if (
                isProduction &&
                ["localhost", "127.0.0.1", "[::1]"]
                    .includes(url.hostname)
            ) {
                errors.push(
                    "Local origins are not allowed in production."
                );
            }

        } catch {

            errors.push(
                "Invalid URL in ALLOWED_ORIGINS."
            );

        }

    }

    if (
        !Number.isInteger(TRUST_PROXY) ||
        TRUST_PROXY < 0
    ) {
        errors.push("Invalid TRUST_PROXY value.");
    }

    if (errors.length > 0) {

        throw new Error(
            "Environment validation failed:\n" +
            errors.map(error => `- ${error}`).join("\n")
        );

    }

    return true;

}


// ==========================================
// EXPORT CONFIGURATION
// ==========================================

module.exports = Object.freeze({

    NODE_ENV,
    isProduction,
    PORT,
    MONGO_URI,
    JWT_SECRET,
    ALLOWED_ORIGINS: Object.freeze(ALLOWED_ORIGINS),
    TRUST_PROXY,
    validateEnvironment

});