const express = require("express");

const router = express.Router();

const protectAdmin =
    require("../middleware/authMiddleware");

const {

    getSettings,

    updateSettings,

    getPublicSettings

} = require("../controllers/settingsController");


// PUBLIC SETTINGS

router.get("/public", getPublicSettings);


// PROTECTED ADMIN SETTINGS

router.get("/", protectAdmin, getSettings);

router.put("/", protectAdmin, updateSettings);


module.exports = router;