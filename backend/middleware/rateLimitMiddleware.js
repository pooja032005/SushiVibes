// ==========================================
// SUSHIVIBES API RATE LIMITING
// ==========================================

const { rateLimit } = require("express-rate-limit");


// ==========================================
// GENERAL API RATE LIMITER
// ==========================================

const generalLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    max: 300,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    skip: (req) => req.method === "OPTIONS",

    handler: (req, res) => {

        return res.status(429).json({

            success: false,

            message:
                "Too many requests. Please try again later."

        });

    }

});


// ==========================================
// PUBLIC RESERVATION RATE LIMITER
// ==========================================

const reservationLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    max: 10,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    handler: (req, res) => {

        return res.status(429).json({

            success: false,

            message:
                "Too many reservation requests. Please try again later."

        });

    }

});


// ==========================================
// EXPORT MIDDLEWARE
// ==========================================

module.exports = {

    generalLimiter,

    reservationLimiter

};