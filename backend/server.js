// ==========================================
// SUSHIVIBES BACKEND SERVER
// ==========================================

const {
    NODE_ENV,
    isProduction,
    PORT,
    ALLOWED_ORIGINS,
    TRUST_PROXY,
    validateEnvironment
} = require("./config/environment");

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const corsOptions = require("./config/corsOptions");
const {
    generalLimiter
} = require("./middleware/rateLimitMiddleware");

const {
    notFound,
    errorHandler
} = require("./middleware/errorMiddleware");
const securityMiddleware = require("./config/security");

// ==========================================
// IMPORT API ROUTES
// ==========================================

const reservationRoutes =
    require("./routes/reservationRoutes");

const adminRoutes =
    require("./routes/adminRoutes");

const tableRoutes =
    require("./routes/tableRoutes");

const analyticsRoutes =
    require("./routes/analyticsRoutes");

const customerRoutes =
    require("./routes/customerRoutes");

const reportRoutes =
    require("./routes/reportRoutes");

const settingsRoutes =
    require("./routes/settingsRoutes");


// ==========================================
// INITIALIZE EXPRESS
// ==========================================

const app = express();


// ==========================================
// SERVER CONFIGURATION
// ==========================================

app.disable("x-powered-by");

app.set(
    "trust proxy",
    TRUST_PROXY === 0 ? false : TRUST_PROXY
);


// ==========================================
// MIDDLEWARE
// ==========================================

// HTTP security headers

app.use(securityMiddleware);

// Restricted CORS

app.use(cors(corsOptions));

// General API rate limiting

app.use("/api", generalLimiter);

// Request body limits

app.use(express.json({
    limit: "10kb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "10kb"
}));


// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {

    res.json({

        success: true,

        message:
            "SushiVibes Backend is running successfully!"

    });

});


// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {

    const connected =
        mongoose.connection.readyState === 1;

    res.set("Cache-Control", "no-store");

    res.status(connected ? 200 : 503).json({

        success: connected,

        status: connected
            ? "Server is healthy"
            : "Database unavailable",

        database: connected
            ? "Connected"
            : "Disconnected"

    });

});


// ==========================================
// API ROUTES
// ==========================================

app.use("/api/reservations", reservationRoutes);

app.use("/api/admin", adminRoutes);

app.use("/api/tables", tableRoutes);

app.use("/api/analytics", analyticsRoutes);

app.use("/api/customers", customerRoutes);

app.use("/api/reports", reportRoutes);

app.use("/api/settings", settingsRoutes);

// ==========================================
// GLOBAL ERROR HANDLING
// ==========================================

// Handle unknown endpoints

app.use(notFound);

// Handle application errors

app.use(errorHandler);

// ==========================================
// CORS ERROR HANDLING
// ==========================================

app.use((error, req, res, next) => {

    if (error.code === "CORS_DENIED") {

        return res.status(403).json({

            success: false,

            message: "Origin is not allowed by CORS."

        });

    }

    next(error);
});


// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {

    try {

        // Validate environment before connecting

        validateEnvironment();

        console.log(
            "\n===================================="
        );

        console.log(
            "SUSHIVIBES SERVER INITIALIZATION"
        );

        console.log(
            "===================================="
        );

        console.log("Environment:", NODE_ENV);

        console.log("Port:", PORT);

        console.log("Trust proxy:", TRUST_PROXY);

        console.log(
            "Allowed origins:",
            ALLOWED_ORIGINS.join(", ")
        );

        // Connect to MongoDB Atlas

        await connectDB();

        // Start Express server

        app.listen(PORT, () => {

            console.log(
                "\n===================================="
            );

            console.log(
                "SUSHIVIBES SERVER STARTED"
            );

            console.log(
                "===================================="
            );

            console.log(
                `Server running on port ${PORT}`
            );

            if (!isProduction) {

                console.log(
                    `http://localhost:${PORT}`
                );

            }

            console.log(
                "Restricted CORS: ENABLED"
            );

            console.log(
                "====================================\n"
            );

        });

    } catch (error) {

        console.error(
            "Server startup failed:",
            error.message
        );

        process.exit(1);

    }

};

startServer();