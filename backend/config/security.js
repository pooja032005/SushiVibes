// ==========================================
// SUSHIVIBES HTTP SECURITY CONFIGURATION
// ==========================================

const helmet = require("helmet");

const {
    isProduction
} = require("./environment");

const securityMiddleware = helmet({

    // Restrictive policy for the API server

    contentSecurityPolicy: {

        useDefaults: false,

        directives: {

            defaultSrc: ["'none'"],

            baseUri: ["'none'"],

            frameAncestors: ["'none'"],

            formAction: ["'none'"]

        }

    },

    // Prevent MIME type sniffing

    xContentTypeOptions: true,

    // Prevent API pages from being framed

    xFrameOptions: {
        action: "deny"
    },

    // Restrict referrer information

    referrerPolicy: {
        policy: "no-referrer"
    },

    // Support separately hosted frontend

    crossOriginResourcePolicy: {
        policy: "cross-origin"
    },

    crossOriginEmbedderPolicy: false,

    // Enforce HTTPS in production only

    strictTransportSecurity: isProduction
        ? {
            maxAge: 31536000,
            includeSubDomains: false,
            preload: false
        }
        : false,

    // Hide Express identification

    xPoweredBy: true

});

module.exports = securityMiddleware;