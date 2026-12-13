const express = require("express");

const router = express.Router();

const protectAdmin =
    require("../middleware/authMiddleware");

const {
    getTableAvailability
} = require("../controllers/tableController");


router.get(
    "/availability",
    protectAdmin,
    getTableAvailability
);


module.exports = router;