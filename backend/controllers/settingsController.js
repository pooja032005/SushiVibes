const Settings = require("../models/Settings");


// ==========================================
// GET OR INITIALIZE SETTINGS
// ==========================================

async function initializeSettings() {

    return Settings.findOneAndUpdate(

        { settingsKey: "restaurant" },

        {
            $setOnInsert: {
                settingsKey: "restaurant"
            }
        },

        {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true
        }

    );

}


// ==========================================
// GET ADMIN SETTINGS
// ==========================================

const getSettings = async (req, res) => {

    try {

        const settings = await initializeSettings();

        res.setHeader("Cache-Control", "no-store");

        return res.status(200).json({

            success: true,
            settings

        });

    } catch (error) {

        console.error("Settings error:", error.message);

        return res.status(500).json({

            success: false,
            message: "Unable to load restaurant settings."

        });

    }

};


// ==========================================
// UPDATE RESTAURANT SETTINGS
// ==========================================

const updateSettings = async (req, res) => {

    try {

        const allowedFields = [

            "restaurantName",
            "contactEmail",
            "contactPhone",
            "address",
            "lunchOpening",
            "lunchClosing",
            "dinnerOpening",
            "dinnerClosing",
            "maximumGuests",
            "diningDuration",
            "bookingInterval",
            "advanceBookingDays",
            "onlineReservations"

        ];

        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {

            return res.status(400).json({
                success: false,
                message: "Invalid settings data."
            });

        }

        const updates = {};

        for (const field of allowedFields) {

            if (
                Object.prototype.hasOwnProperty.call(
                    req.body,
                    field
                )
            ) {

                updates[field] = req.body[field];

            }

        }

        if (!Object.keys(updates).length) {

            return res.status(400).json({

                success: false,
                message: "No valid settings provided."

            });

        }


        // VALIDATE INPUT TYPES

        const numberFields = [

            "maximumGuests",
            "diningDuration",
            "bookingInterval",
            "advanceBookingDays"

        ];

        for (const [field, value] of Object.entries(updates)) {

            const expectedType = numberFields.includes(field)

                ? "number"

                : field === "onlineReservations"

                    ? "boolean"

                    : "string";

            if (typeof value !== expectedType) {

                return res.status(400).json({

                    success: false,
                    message: `Invalid value for ${field}.`

                });

            }

        }


        const settings = await initializeSettings();

        settings.set(updates);

        await settings.validate();


        // VALIDATE OPERATING HOURS

        if (
            settings.lunchOpening >= settings.lunchClosing ||
            settings.dinnerOpening >= settings.dinnerClosing ||
            settings.lunchClosing > settings.dinnerOpening
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid or overlapping operating hours."

            });

        }


        // CONVERT TIME TO MINUTES

        const toMinutes = time => {

            const [hours, minutes] =
                time.split(":").map(Number);

            return hours * 60 + minutes;

        };


        const lunchDuration =

            toMinutes(settings.lunchClosing) -
            toMinutes(settings.lunchOpening);

        const dinnerDuration =

            toMinutes(settings.dinnerClosing) -
            toMinutes(settings.dinnerOpening);


        if (
            settings.diningDuration > lunchDuration ||
            settings.diningDuration > dinnerDuration
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Dining duration exceeds operating hours."

            });

        }


        await settings.save();

        return res.status(200).json({

            success: true,

            message: "Restaurant settings updated successfully!",

            settings

        });

    } catch (error) {

        console.error(
            "Settings update error:",
            error.message
        );

        if (error.name === "ValidationError") {

            return res.status(400).json({

                success: false,
                message: error.message

            });

        }

        return res.status(500).json({

            success: false,

            message: "Unable to update restaurant settings."

        });

    }

};


// ==========================================
// GENERATE AVAILABLE BOOKING TIME SLOTS
// ==========================================

function generateTimeSlots(settings) {

    const slots = [];

    const toMinutes = time => {

        const [hours, minutes] =
            time.split(":").map(Number);

        return hours * 60 + minutes;

    };

    const periods = [

        [
            settings.lunchOpening,
            settings.lunchClosing
        ],

        [
            settings.dinnerOpening,
            settings.dinnerClosing
        ]

    ];

    periods.forEach(([opening, closing]) => {

        const start = toMinutes(opening);

        const end = toMinutes(closing);

        for (

            let time = start;

            time + settings.diningDuration <= end;

            time += settings.bookingInterval

        ) {

            const hours = String(
                Math.floor(time / 60)
            ).padStart(2, "0");

            const minutes = String(
                time % 60
            ).padStart(2, "0");

            slots.push(`${hours}:${minutes}`);

        }

    });

    return slots;

}


// ==========================================
// PUBLIC RESTAURANT CONFIGURATION
// ==========================================

const getPublicSettings = async (req, res) => {

    try {

        const settings = await initializeSettings();

        res.setHeader("Cache-Control", "no-store");

        return res.status(200).json({

            success: true,

            settings: {

                restaurantName: settings.restaurantName,

                contactEmail: settings.contactEmail,

                contactPhone: settings.contactPhone,

                address: settings.address,

                lunchOpening: settings.lunchOpening,

                lunchClosing: settings.lunchClosing,

                dinnerOpening: settings.dinnerOpening,

                dinnerClosing: settings.dinnerClosing,

                maximumGuests: settings.maximumGuests,

                diningDuration: settings.diningDuration,

                advanceBookingDays:
                    settings.advanceBookingDays,

                onlineReservations:
                    settings.onlineReservations,

                timeSlots: generateTimeSlots(settings)

            }

        });

    } catch (error) {

        console.error(
            "Public settings error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Unable to load restaurant information."

        });

    }

};


module.exports = {

    getSettings,

    updateSettings,

    getPublicSettings,

    generateTimeSlots,

    initializeSettings

};