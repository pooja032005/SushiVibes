const express = require("express");

const router = express.Router();

const protectAdmin =
    require("../middleware/authMiddleware");

const {

    getAnalytics

} = require("../controllers/analyticsController");


router.get(

    "/",

    protectAdmin,

    getAnalytics

);


module.exports = router;