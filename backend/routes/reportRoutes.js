const express = require("express");

const router = express.Router();

const protectAdmin =
    require("../middleware/authMiddleware");

const {

    getReservationReport,

    getAdvancedReport

} = require("../controllers/reportController");


// RESERVATION REPORT

router.get(
    "/reservations",
    protectAdmin,
    getReservationReport
);


// ADVANCED BUSINESS REPORTS

router.get(
    "/:type",
    protectAdmin,
    getAdvancedReport
);


module.exports = router;