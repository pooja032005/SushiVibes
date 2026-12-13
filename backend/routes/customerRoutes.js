const express = require("express");

const router = express.Router();

const protectAdmin =
    require("../middleware/authMiddleware");

const {

    getCustomers,

    getCustomerDetails

} = require("../controllers/customerController");


// CUSTOMER DIRECTORY

router.get(

    "/",

    protectAdmin,

    getCustomers

);


// INDIVIDUAL CUSTOMER PROFILE

router.get(

    "/details",

    protectAdmin,

    getCustomerDetails

);


module.exports = router;