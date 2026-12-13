const Table = require("../models/Table");

const TableBooking = require("../models/TableBooking");

const {
    generateSlots
} = require("../services/tableAllocation");

const {

    initializeSettings,

    generateTimeSlots

} = require("./settingsController");


// ==========================================
// DYNAMIC TABLE AVAILABILITY
// ==========================================

const getTableAvailability = async (req, res) => {

    try {

        const { date, time } = req.query;


        // LOAD RESTAURANT SETTINGS

        const settings = await initializeSettings();

        const allowedTimes = generateTimeSlots(settings);


        // VALIDATE DATE AND TIME

        if (

            typeof date !== "string" ||

            !/^\d{4}-\d{2}-\d{2}$/.test(date) ||

            typeof time !== "string" ||

            !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)

        ) {

            return res.status(400).json({

                success: false,

                message: "Select a valid date and time."

            });

        }


        const parsedDate = new Date(
            `${date}T00:00:00Z`
        );

        if (

            Number.isNaN(parsedDate.getTime()) ||

            parsedDate.toISOString().slice(0, 10) !== date

        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid calendar date."

            });

        }


        // GENERATE OCCUPANCY SLOTS

        const duration = settings.diningDuration;

        const slots = generateSlots(

            date,

            time,

            duration

        );


        // LOAD TABLES AND BOOKINGS

        const [tables, bookings] = await Promise.all([

            Table.find()

                .sort({
                    tableNumber: 1
                })

                .lean(),


            TableBooking.find({

                slotStart: {

                    $in: slots

                }

            })

                .populate(

                    "reservation",

                    "fullName guests reservationDate " +
                    "reservationTime durationMinutes status"

                )

                .lean()

        ]);


        // CALCULATE TABLE AVAILABILITY

        const tableAvailability = tables.map(table => {

            const matchingBookings = bookings.filter(

                booking =>

                    booking.table.toString() ===

                    table._id.toString()

            );


            const uniqueReservations = new Map();


            matchingBookings.forEach(booking => {

                if (booking.reservation) {

                    uniqueReservations.set(

                        booking.reservation._id.toString(),

                        booking.reservation

                    );

                }

            });


            const reservations = [

                ...uniqueReservations.values()

            ];


            const status = !table.isActive

                ? "Inactive"

                : matchingBookings.length

                    ? "Booked"

                    : "Available";


            return {

                ...table,

                status,

                reservations

            };

        });


        // CALCULATE AVAILABILITY STATISTICS

        const stats = {

            totalTables: tables.length,

            totalSeats: tables.reduce(

                (sum, table) => sum + table.capacity,

                0

            ),

            availableTables: tableAvailability.filter(

                table => table.status === "Available"

            ).length,

            bookedTables: tableAvailability.filter(

                table => table.status === "Booked"

            ).length,

            inactiveTables: tableAvailability.filter(

                table => table.status === "Inactive"

            ).length,

            availableSeats: tableAvailability

                .filter(table =>
                    table.status === "Available"
                )

                .reduce(

                    (sum, table) => sum + table.capacity,

                    0

                )

        };


        return res.status(200).json({

            success: true,

            date,

            time,

            durationMinutes: duration,

            isScheduledBookingTime:
                allowedTimes.includes(time),

            onlineReservations:
                settings.onlineReservations,

            timeSlots: allowedTimes,

            stats,

            tables: tableAvailability

        });

    } catch (error) {

        console.error(

            "Table availability error:",

            error.message

        );

        return res.status(500).json({

            success: false,

            message: "Unable to load table availability."

        });

    }

};


module.exports = {

    getTableAvailability

};