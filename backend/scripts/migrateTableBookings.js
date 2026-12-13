require("dotenv").config({
    path: require("path").join(__dirname, "../.env")
});

const mongoose = require("mongoose");

const connectDB = require("../config/db");

const Reservation = require("../models/Reservation");

const Table = require("../models/Table");

const TableBooking = require("../models/TableBooking");

const {
    generateSlots
} = require("../services/tableAllocation");


// ==========================================
// MIGRATE EXISTING TABLE BOOKINGS
// ==========================================

async function migrateTableBookings() {

    let session;

    const dryRun = process.argv.includes("--dry-run");

    try {

        await connectDB();

        await TableBooking.init();

        session = await mongoose.startSession();

        let summary;

        await session.withTransaction(async () => {

            // LOAD CONFIRMED RESERVATIONS

            const reservations = await Reservation.find({

                status: "Confirmed",

                assignedTable: {
                    $ne: null
                }

            })
                .session(session)
                .lean();


            // LOAD EXISTING TABLES

            const tables = await Table.find()
                .select("_id")
                .session(session)
                .lean();


            const validTables = new Set(

                tables.map(table =>
                    table._id.toString()
                )

            );


            // LOAD OLD OCCUPANCY RECORDS

            const existingBookings =
                await TableBooking.find()
                    .session(session)
                    .lean();


            const confirmedMap = new Map(

                reservations.map(reservation => [

                    reservation._id.toString(),

                    reservation

                ])

            );


            // VALIDATE EXISTING REFERENCES

            for (const booking of existingBookings) {

                const reservation = confirmedMap.get(
                    booking.reservation.toString()
                );

                if (

                    !reservation ||

                    reservation.assignedTable.toString() !==
                        booking.table.toString()

                ) {

                    throw new Error(

                        "Inconsistent existing booking found. " +
                        "Migration stopped for manual review."

                    );

                }

            }


            // PREPARE NEW OCCUPANCY RECORDS

            const newBookings = [];

            const occupancyKeys = new Set();


            for (const reservation of reservations) {

                const tableId =
                    reservation.assignedTable.toString();


                if (!validTables.has(tableId)) {

                    throw new Error(

                        `Assigned table missing for reservation ${reservation._id}`

                    );

                }


                const duration =
                    reservation.durationMinutes ?? 60;


                const slots = generateSlots(

                    reservation.reservationDate,

                    reservation.reservationTime,

                    duration

                );


                for (const slot of slots) {

                    const key =
                        `${tableId}:${slot.getTime()}`;


                    // PREVENT EXISTING BOOKING CONFLICTS

                    if (occupancyKeys.has(key)) {

                        throw new Error(

                            "Overlapping existing reservations detected. " +
                            "Migration cancelled."

                        );

                    }


                    occupancyKeys.add(key);


                    newBookings.push({

                        table: reservation.assignedTable,

                        reservation: reservation._id,

                        slotStart: slot

                    });

                }

            }


            summary = {

                confirmedReservations: reservations.length,

                previousRecords: existingBookings.length,

                newRecords: newBookings.length

            };


            // DRY RUN DOES NOT MODIFY DATABASE

            if (dryRun) {

                return;

            }


            // REBUILD OCCUPANCY RECORDS

            await TableBooking.deleteMany(

                {},

                { session }

            );


            if (newBookings.length > 0) {

                await TableBooking.insertMany(

                    newBookings,

                    {

                        session,

                        ordered: true

                    }

                );

            }


            // VERIFY MIGRATED RECORD COUNT

            const migratedCount =
                await TableBooking.countDocuments({})
                    .session(session);


            if (migratedCount !== newBookings.length) {

                throw new Error(

                    "Migration record count mismatch."

                );

            }

        });


        console.log("\n================================");

        console.log(

            dryRun
                ? "MIGRATION DRY RUN SUCCESSFUL"
                : "MIGRATION COMPLETED SUCCESSFULLY"

        );

        console.log("================================");


        console.log(

            "Confirmed assigned reservations:",

            summary.confirmedReservations

        );


        console.log(

            "Previous occupancy records:",

            summary.previousRecords

        );


        console.log(

            "New occupancy records:",

            summary.newRecords

        );


        if (dryRun) {

            console.log(
                "\nDry run only. No occupancy records were changed."
            );

        }

    } catch (error) {

        console.error(

            "Migration failed:",

            error.message

        );

        process.exitCode = 1;

    } finally {

        if (session) {

            await session.endSession();

        }

        await mongoose.disconnect();

    }

}


migrateTableBookings();