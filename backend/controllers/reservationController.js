const {
    initializeSettings,
    generateTimeSlots
} = require("./settingsController");

const mongoose = require("mongoose");

const Reservation = require("../models/Reservation");

const TableBooking = require("../models/TableBooking");

const {
    allocateTable,
    releaseTable
} = require("../services/tableAllocation");

// ==========================================
// RESTAURANT DATE HELPERS
// ==========================================

function getISTDate(date = new Date()) {

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const get = type =>
        parts.find(part => part.type === type).value;

    return `${get("year")}-${get("month")}-${get("day")}`;

}


function addBookingDays(dateString, days) {

    const date = new Date(
        `${dateString}T00:00:00Z`
    );

    date.setUTCDate(
        date.getUTCDate() + days
    );

    return date.toISOString().slice(0, 10);

}
// ==========================================
// CREATE NEW RESERVATION - PUBLIC
// ==========================================

const createReservation = async (req, res) => {

    try {

        const {
            fullName,
            email,
            phone,
            guests,
            reservationDate,
            reservationTime,
            specialRequests
        } = req.body || {};


        // LOAD RESTAURANT SETTINGS

        const settings = await initializeSettings();


        // CHECK ONLINE RESERVATION STATUS

        if (!settings.onlineReservations) {

            return res.status(503).json({

                success: false,

                message:
                    "Online reservations are temporarily closed."

            });

        }


        // VALIDATE GUEST COUNT

        const guestCount = Number(guests);

        if (

            !["number", "string"].includes(typeof guests) ||

            !Number.isInteger(guestCount) ||

            guestCount < 1 ||

            guestCount > settings.maximumGuests

        ) {

            return res.status(400).json({

                success: false,

                message:
                    `Reservations allow 1 to ${settings.maximumGuests} guests.`

            });

        }


        // VALIDATE DATE AND TIME FORMAT

        if (

            typeof reservationDate !== "string" ||

            typeof reservationTime !== "string" ||

            !/^\d{4}-\d{2}-\d{2}$/.test(reservationDate) ||

            !/^([01]\d|2[0-3]):[0-5]\d$/.test(reservationTime)

        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid reservation date or time."

            });

        }


        // VALIDATE ACTUAL CALENDAR DATE

        const calendarDate = new Date(
            `${reservationDate}T00:00:00Z`
        );

        if (

            Number.isNaN(calendarDate.getTime()) ||

            calendarDate.toISOString().slice(0, 10)
                !== reservationDate

        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid calendar date."

            });

        }


        // VALIDATE ADVANCE BOOKING LIMIT

        const today = getISTDate();

        const maximumDate = addBookingDays(
            today,
            settings.advanceBookingDays
        );

        if (

            reservationDate < today ||

            reservationDate > maximumDate

        ) {

            return res.status(400).json({

                success: false,

                message:
                    `Reservations can be made up to ${settings.advanceBookingDays} days in advance.`

            });

        }


        // VALIDATE DYNAMIC BOOKING TIME SLOTS

        const allowedTimes =
            generateTimeSlots(settings);

        if (!allowedTimes.includes(reservationTime)) {

            return res.status(400).json({

                success: false,

                message:
                    "Selected time is outside the current booking schedule."

            });

        }


        // VALIDATE FUTURE BOOKING TIME - IST

        const selectedDateTime = new Date(
            `${reservationDate}T${reservationTime}:00+05:30`
        );

        if (

            Number.isNaN(selectedDateTime.getTime()) ||

            selectedDateTime <= new Date()

        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Please select a future date and time."

            });

        }

        // STORE RESERVATION IN MONGODB

        const reservation = await Reservation.create({

            fullName,

            email,

            phone,

            guests: guestCount,

            reservationDate,

            reservationTime,

            specialRequests,

            assignedTable: null,

            durationMinutes: settings.diningDuration,

            status: "Pending"

        });


        return res.status(201).json({

            success: true,

            message:
                "Reservation request submitted successfully!",

            reservation: {

                id: reservation._id,

                fullName: reservation.fullName,

                guests: reservation.guests,

                reservationDate: reservation.reservationDate,

                reservationTime: reservation.reservationTime,

                durationMinutes: reservation.durationMinutes,

                status: reservation.status

            }

        });

    } catch (error) {

        if (

            error.name === "ValidationError" ||

            error.name === "CastError"

        ) {

            return res.status(400).json({

                success: false,

                message: error.message

            });

        }

        console.error(
            "Reservation creation error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Unable to create reservation."

        });

    }

};

// ==========================================
// GET ALL RESERVATIONS - ADMIN
// ==========================================

const getAllReservations = async (req, res) => {

    try {

        const reservations = await Reservation.find()

            .populate(
                "assignedTable",
                "tableNumber capacity section"
            )

            .sort({
                createdAt: -1
            })

            .lean();


        return res.status(200).json({

            success: true,

            count: reservations.length,

            reservations

        });

    } catch (error) {

        console.error(
            "Fetch reservations error:",
            error.message
        );

        return res.status(500).json({

            success: false,

            message: "Unable to fetch reservations"

        });

    }

};


// ==========================================
// SMART RESERVATION STATUS UPDATE - ADMIN
// ==========================================

const updateReservationStatus = async (req, res) => {

    const { id } = req.params;

    const { status } = req.body || {};


    // Validate reservation ID

    if (!/^[a-fA-F0-9]{24}$/.test(id)) {

        return res.status(400).json({

            success: false,

            message: "Invalid reservation ID"

        });

    }


    // Allowed status transitions

    const allowedTransitions = {

        Pending: [
            "Confirmed",
            "Rejected"
        ],

        Confirmed: [
            "Cancelled"
        ],

        Rejected: [],

        Cancelled: []

    };


    // Validate requested status

    if (
        ![
            "Confirmed",
            "Rejected",
            "Cancelled"
        ].includes(status)
    ) {

        return res.status(400).json({

            success: false,

            message: "Invalid reservation status"

        });

    }


    let session;


    try {

        // Ensure unique occupancy index is ready

        await TableBooking.init();


        // Start MongoDB session

        session = await mongoose.startSession();


        // Start transaction

        await session.withTransaction(async () => {


            // Find reservation

            const reservation =
                await Reservation.findById(id)
                    .session(session);


            if (!reservation) {

                const error = new Error(
                    "Reservation not found"
                );

                error.statusCode = 404;

                throw error;

            }


            // Validate status transition

            const allowed =
                allowedTransitions[reservation.status] || [];


            if (!allowed.includes(status)) {

                const error = new Error(

                    `Cannot change ${reservation.status} to ${status}`

                );

                error.statusCode = 400;

                throw error;

            }


            // ==========================================
            // CONFIRM RESERVATION
            // ==========================================

            if (status === "Confirmed") {


                // Validate future booking time

                const bookingTime = new Date(

                    `${reservation.reservationDate}T${reservation.reservationTime}:00+05:30`

                );


                if (

                    Number.isNaN(bookingTime.getTime()) ||

                    bookingTime <= new Date()

                ) {

                    const error = new Error(

                        "Cannot confirm a past reservation"

                    );

                    error.statusCode = 400;

                    throw error;

                }


                // ==========================================
                // CHECK EXISTING UNASSIGNED RESERVATIONS
                // ==========================================

                const unassignedReservations =
                    await Reservation.find({

                        status: "Confirmed",

                        assignedTable: null

                    })

                    .select(
                        "reservationDate reservationTime durationMinutes"
)

                    .session(session)

                    .lean();


                const unassignedBooking =
                    unassignedReservations.some(item => {

                        const start = new Date(

                            `${item.reservationDate}T${item.reservationTime}:00+05:30`

                        );

                        return (

                            Number.isNaN(start.getTime()) ||

                            start.getTime() +
                            (item.durationMinutes ?? 60) * 60 * 1000 > Date.now()

                        );

                    });


                if (unassignedBooking) {

                    const error = new Error(

                        "Existing confirmed reservations require table allocation first."

                    );

                    error.statusCode = 409;

                    throw error;

                }


                // ==========================================
                // SMART TABLE ALLOCATION
                // ==========================================

                const selectedTable =
                    await allocateTable(

                        reservation,

                        session

                    );


                // Assign selected table

                reservation.assignedTable =
                    selectedTable._id;


                // Set dining duration

                reservation.durationMinutes =
                     reservation.durationMinutes ?? 60;

            }


            // ==========================================
            // REJECT RESERVATION
            // ==========================================

            if (status === "Rejected") {

                reservation.assignedTable = null;

            }


            // ==========================================
            // CANCEL RESERVATION
            // ==========================================

            if (status === "Cancelled") {


                // Release all occupied table slots

                await releaseTable(

                    reservation._id,

                    session

                );


                // Remove assigned table

                reservation.assignedTable = null;

            }


            // ==========================================
            // UPDATE RESERVATION STATUS
            // ==========================================

            reservation.status = status;


            await reservation.save({

                session

            });

        });


        // Retrieve updated reservation with table details

        const updatedReservation =
            await Reservation.findById(id)

                .populate(

                    "assignedTable",

                    "tableNumber capacity section"

                )

                .lean();


        return res.status(200).json({

            success: true,

            message: `Reservation ${status.toLowerCase()} successfully!`,

            reservation: updatedReservation

        });

    } catch (error) {

        console.error(

            "Reservation update error:",

            error.message

        );


        // Handle concurrent table booking conflict

        if (error.code === 11000) {

            return res.status(409).json({

                success: false,

                message: "The selected table was just booked. Please try again."

            });

        }


        return res.status(error.statusCode || 500).json({

            success: false,

            message: error.statusCode

                ? error.message

                : "Unable to update reservation status"

        });

    } finally {

        if (session) {

            await session.endSession();

        }

    }

};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {

    createReservation,

    getAllReservations,

    updateReservationStatus

};