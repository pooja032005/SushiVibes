const express = require("express");

const { rateLimit } = require("express-rate-limit");

const router = express.Router();

const {
    loginAdmin,
    changePassword,
    getDashboardStats
} = require("../controllers/adminController");

const protectAdmin =
    require("../middleware/authMiddleware");


// ==========================================
// LOGIN RATE LIMITER
// ==========================================

const loginLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 10,

    standardHeaders: true,

    legacyHeaders: false,

    skipSuccessfulRequests: true,

    message: {

        success: false,

        message:
            "Too many login attempts. Try again after 15 minutes."

    }

});


// ==========================================
// PASSWORD CHANGE RATE LIMITER
// ==========================================

const passwordLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 5,

    standardHeaders: true,

    legacyHeaders: false,

    skipSuccessfulRequests: true,

    keyGenerator: req => req.admin._id.toString(),

    message: {

        success: false,

        message:
            "Too many password change attempts. Try again after 15 minutes."

    }

});


// ==========================================
// ADMIN LOGIN
// ==========================================

router.post(

    "/login",

    loginLimiter,

    loginAdmin

);


// ==========================================
// ADMIN PROFILE
// ==========================================

router.get("/me", protectAdmin, (req, res) => {

    res.setHeader("Cache-Control", "no-store");

    res.json({

        success: true,

        admin: {

            id: req.admin._id,

            username: req.admin.username,

            email: req.admin.email,

            role: req.admin.role,

            passwordChangedAt:
                req.admin.passwordChangedAt

        }

    });

});


// ==========================================
// CHANGE PASSWORD
// ==========================================

router.put(

    "/change-password",

    protectAdmin,

    passwordLimiter,

    changePassword

);


// ==========================================
// DASHBOARD STATISTICS
// ==========================================

router.get(

    "/dashboard",

    protectAdmin,

    getDashboardStats

);

module.exports = router;