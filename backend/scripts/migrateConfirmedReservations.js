require("dotenv").config({

    path: require("path").join(
        __dirname,
        "../.env"
    )

});

const mongoose = require("mongoose");

const connectDB = require("../config/db");

const Reservation = require("../models/Reservation");

const TableBooking = require("../models/TableBooking");

const {

    allocateTable

} = require("../services/tableAllocation");


async function migrateReservations() {

    try {

        await connectDB();

        await TableBooking.init();


        const reservations = await Reservation.find({

            status: "Confirmed",

            assignedTable: null

        }).sort({

            reservationDate: 1,

            reservationTime: 1,

            createdAt: 1

        });


        console.log(
            `Unassigned confirmed reservations: ${reservations.length}`
        );


        for (const item of reservations) {

            const bookingTime = new Date(

                `${item.reservationDate}T${item.reservationTime}:00+05:30`

            );


            if (bookingTime <= new Date()) {

                console.log(
                    `Skipping past reservation: ${item._id}`
                );

                continue;

            }


            const session = await mongoose.startSession();

            let assignedTableNumber;


            try {

                await session.withTransaction(async () => {

                    const reservation =
                        await Reservation.findOne({

                            _id: item._id,

                            status: "Confirmed",

                            assignedTable: null

                        }).session(session);


                    if (!reservation) return;


                    const table = await allocateTable(

                        reservation,

                        session

                    );


                    reservation.assignedTable = table._id;

                    reservation.durationMinutes = 60;


                    await reservation.save({

                        session

                    });


                    assignedTableNumber = table.tableNumber;

                });


                if (assignedTableNumber) {

                    console.log(
                        `${item._id} assigned to ${assignedTableNumber}`
                    );

                }

            } catch (error) {

                console.error(
                    `Migration failed for ${item._id}:`,
                    error.message
                );

                process.exitCode = 1;

            } finally {

                await session.endSession();

            }

        }


        console.log("Migration finished.");

    } catch (error) {

        console.error(error.message);

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

}


migrateReservations();