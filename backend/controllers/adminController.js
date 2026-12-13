const Admin = require("../models/Admin");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Reservation = require("../models/Reservation");


// ==========================================
// ADMIN LOGIN
// ==========================================

const loginAdmin = async (req, res) => {

    try {

        const { username, password } = req.body || {};

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password ||
            username.length > 30 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {

            return res.status(400).json({
                success: false,
                message: "Valid username and password are required."
            });

        }

        const admin = await Admin.findOne({

            username: username.trim().toLowerCase()

        }).select("+password");

        if (!admin || !admin.isActive) {

            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });

        }

        const isPasswordValid = await bcrypt.compare(
            password,
            admin.password
        );

        if (!isPasswordValid) {

            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });

        }


        // GENERATE JWT WITH TOKEN VERSION

        const token = jwt.sign(

            {
                id: admin._id.toString(),
                role: admin.role,
                tokenVersion: admin.tokenVersion ?? 0
            },

            process.env.JWT_SECRET,

            {
                expiresIn: "2h",
                algorithm: "HS256"
            }

        );

        return res.status(200).json({

            success: true,

            message: "Admin login successful!",

            token,

            admin: {
                id: admin._id,
                username: admin.username,
                email: admin.email,
                role: admin.role
            }

        });

    } catch (error) {

        console.error(
            "Admin login error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to login."
        });

    }

};


// ==========================================
// CHANGE ADMIN PASSWORD
// ==========================================

const changePassword = async (req, res) => {

    try {

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body || {};


        // VALIDATE INPUT TYPES

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            typeof confirmPassword !== "string" ||
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {

            return res.status(400).json({
                success: false,
                message: "All password fields are required."
            });

        }


        // BCRYPT PASSWORD LENGTH LIMIT

        if (
            Buffer.byteLength(currentPassword, "utf8") > 72 ||
            Buffer.byteLength(newPassword, "utf8") > 72 ||
            Buffer.byteLength(confirmPassword, "utf8") > 72
        ) {

            return res.status(400).json({
                success: false,
                message: "Passwords must not exceed 72 UTF-8 bytes."
            });

        }


        // CONFIRM PASSWORD

        if (newPassword !== confirmPassword) {

            return res.status(400).json({
                success: false,
                message: "New passwords do not match."
            });

        }


        // PASSWORD STRENGTH VALIDATION

        if (
            newPassword.length < 12 ||
            !/[A-Z]/.test(newPassword) ||
            !/[a-z]/.test(newPassword) ||
            !/[0-9]/.test(newPassword) ||
            !/[^A-Za-z0-9\s]/.test(newPassword)
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Password must contain at least 12 characters, " +
                    "an uppercase letter, a lowercase letter, " +
                    "a number and a special character."

            });

        }


        // FIND ADMINISTRATOR

        const admin = await Admin.findById(
            req.admin._id
        ).select("+password");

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

        if (
            (admin.tokenVersion ?? 0) !==
            req.authTokenVersion
        ) {

            return res.status(401).json({
                success: false,
                message: "Session expired. Please login again."
            });

        }


        // VERIFY CURRENT PASSWORD

        const isCurrentPasswordValid =
            await bcrypt.compare(
                currentPassword,
                admin.password
            );

        if (!isCurrentPasswordValid) {

            return res.status(400).json({
                success: false,
                message: "Current password is incorrect."
            });

        }


        // PREVENT PASSWORD REUSE

        const isSamePassword = await bcrypt.compare(
            newPassword,
            admin.password
        );

        if (isSamePassword) {

            return res.status(400).json({
                success: false,
                message: "New password must differ from your current password."
            });

        }


        // HASH NEW PASSWORD

        const hashedPassword = await bcrypt.hash(
            newPassword,
            12
        );


        // ATOMIC PASSWORD UPDATE
        // Prevent conflicting simultaneous password changes

        const currentVersion = admin.tokenVersion ?? 0;

        const updatedAdmin = await Admin.findOneAndUpdate(

            {
                _id: admin._id,
                password: admin.password,
                isActive: true,
                role: "admin",

                $or: [
                    { tokenVersion: currentVersion },
                    ...(currentVersion === 0
                        ? [{ tokenVersion: { $exists: false } }]
                        : [])
                ]
            },

            {
                $set: {
                    password: hashedPassword,
                    passwordChangedAt: new Date()
                },

                $inc: {
                    tokenVersion: 1
                }
            },

            {
                new: true,
                runValidators: true
            }

        );

        if (!updatedAdmin) {

            return res.status(409).json({
                success: false,
                message: "Account credentials changed. Please login again."
            });

        }


        // ALL PREVIOUS TOKENS ARE NOW INVALID

        return res.status(200).json({

            success: true,

            message:
                "Password updated successfully. Please login again."

        });

    } catch (error) {

        console.error(
            "Password change error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update password."
        });

    }

};


// ==========================================
// DASHBOARD STATISTICS
// ==========================================

const getDashboardStats = async (req, res) => {

    try {

        const [
            totalReservations,
            pendingReservations,
            confirmedReservations,
            rejectedReservations,
            cancelledReservations,
            guestStats,
            recentReservations
        ] = await Promise.all([

            Reservation.countDocuments(),

            Reservation.countDocuments({
                status: "Pending"
            }),

            Reservation.countDocuments({
                status: "Confirmed"
            }),

            Reservation.countDocuments({
                status: "Rejected"
            }),

            Reservation.countDocuments({
                status: "Cancelled"
            }),

            Reservation.aggregate([
                {
                    $match: {
                        status: {
                            $in: ["Pending", "Confirmed"]
                        }
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalGuests: {
                            $sum: "$guests"
                        }
                    }
                }
            ]),

            Reservation.find()
                .select(
                    "fullName guests reservationDate reservationTime status"
                )
                .sort({ createdAt: -1 })
                .limit(5)
                .lean()

        ]);

        const totalGuests =
            guestStats.length > 0
                ? guestStats[0].totalGuests
                : 0;

        return res.status(200).json({

            success: true,

            stats: {
                totalReservations,
                pendingReservations,
                confirmedReservations,
                rejectedReservations,
                cancelledReservations,
                totalGuests
            },

            recentReservations

        });

    } catch (error) {

        console.error(
            "Dashboard statistics error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to load dashboard statistics."
        });

    }

};


module.exports = {

    loginAdmin,

    changePassword,

    getDashboardStats

};