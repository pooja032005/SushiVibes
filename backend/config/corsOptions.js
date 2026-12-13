// ==========================================
// SUSHIVIBES CORS CONFIGURATION
// ==========================================

const {
    ALLOWED_ORIGINS
} = require("./environment");

const corsOptions = {

    origin: function (origin, callback) {

        // Allow non-browser requests such as
        // PowerShell, Postman and testing scripts.

        if (!origin) {
            return callback(null, true);
        }

        // Allow approved frontend origins.

        if (ALLOWED_ORIGINS.includes(origin)) {
            return callback(null, true);
        }

        // Reject unapproved browser origins.

        const error = new Error(
            "Origin is not allowed by CORS."
        );

        error.status = 403;
        error.code = "CORS_DENIED";

        return callback(error);

    },

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    exposedHeaders: [
        "Content-Disposition"
    ],

    credentials: false,

    optionsSuccessStatus: 204,

    maxAge: 600

};

module.exports = corsOptions;