const {
    reservationLimiter
} = require("../middleware/rateLimitMiddleware");
const express = require("express");

const router = express.Router();

const {

    createReservation,

    getAllReservations,

    updateReservationStatus

} = require("../controllers/reservationController");

const protectAdmin =
    require("../middleware/authMiddleware");


// PUBLIC - CREATE RESERVATION

router.post(
    "/",
    reservationLimiter,
    createReservation
);

// ADMIN - GET ALL RESERVATIONS

router.get(
    "/",
    protectAdmin,
    getAllReservations
);


// ADMIN - UPDATE RESERVATION STATUS

router.patch(
    "/:id/status",
    protectAdmin,
    updateReservationStatus
);


module.exports = router;