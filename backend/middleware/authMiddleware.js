const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");

const protectAdmin = async (req, res, next) => {

    try {

        const authHeader = req.headers.authorization;

        if (
            !authHeader ||
            !authHeader.startsWith("Bearer ")
        ) {

            return res.status(401).json({
                success: false,
                message: "Access denied. Token required."
            });

        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(

            token,

            process.env.JWT_SECRET,

            {
                algorithms: ["HS256"]
            }

        );

        if (decoded.role !== "admin") {

            return res.status(403).json({
                success: false,
                message: "Admin access required."
            });

        }

        const admin = await Admin.findById(decoded.id);

        if (
            !admin ||
            !admin.isActive ||
            admin.role !== "admin"
        ) {

            return res.status(401).json({
                success: false,
                message: "Admin account unavailable."
            });

        }


        // VERIFY TOKEN VERSION

        if (
            !Number.isInteger(decoded.tokenVersion) ||
            decoded.tokenVersion !==
                (admin.tokenVersion ?? 0)
        ) {

            return res.status(401).json({

                success: false,

                message:
                    "Session is no longer valid. Please login again."

            });

        }


        // ATTACH AUTHENTICATED ADMIN

        req.admin = admin;

        req.authTokenVersion = decoded.tokenVersion;

        next();

    } catch (error) {

        if (error.name === "TokenExpiredError") {

            return res.status(401).json({
                success: false,
                message: "Session expired. Please login again."
            });

        }

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError" ||
            error.name === "CastError"
        ) {

            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });

        }

        return res.status(500).json({
            success: false,
            message: "Authentication service unavailable."
        });

    }

};

module.exports = protectAdmin;