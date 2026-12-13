require("dotenv").config({

    path: require("path").join(
        __dirname,
        "../.env"
    )

});

const mongoose = require("mongoose");

const connectDB = require("../config/db");

const Table = require("../models/Table");

const TableBooking = require("../models/TableBooking");


const tables = [

    { tableNumber: "T01", capacity: 2, section: "Couple Dining" },

    { tableNumber: "T02", capacity: 2, section: "Couple Dining" },

    { tableNumber: "T03", capacity: 2, section: "Couple Dining" },

    { tableNumber: "T04", capacity: 2, section: "Couple Dining" },

    { tableNumber: "T05", capacity: 4, section: "Family Dining" },

    { tableNumber: "T06", capacity: 4, section: "Family Dining" },

    { tableNumber: "T07", capacity: 4, section: "Family Dining" },

    { tableNumber: "T08", capacity: 4, section: "Family Dining" },

    { tableNumber: "T09", capacity: 6, section: "Group Dining" },

    { tableNumber: "T10", capacity: 8, section: "Premium Dining" },

    { tableNumber: "T11", capacity: 8, section: "Premium Dining" },

    { tableNumber: "T12", capacity: 8, section: "Premium Dining" }

];


async function seedTables() {

    try {

        await connectDB();

        await Table.init();

        await TableBooking.init();

        for (const table of tables) {

            await Table.updateOne(

                {
                    tableNumber: table.tableNumber
                },

                {
                    $setOnInsert: table
                },

                {
                    upsert: true,
                    runValidators: true
                }

            );

        }

        const savedTables = await Table.find()
            .sort({ tableNumber: 1 })
            .lean();

        const totalSeats = savedTables.reduce(

            (sum, table) => sum + table.capacity,

            0

        );

        console.log("\nTables initialized successfully!");

        console.table(

            savedTables.map(table => ({

                Table: table.tableNumber,

                Capacity: table.capacity,

                Section: table.section,

                Active: table.isActive

            }))

        );

        console.log(
            `Total Tables: ${savedTables.length}`
        );

        console.log(
            `Total Seating Capacity: ${totalSeats}`
        );

    } catch (error) {

        console.error(
            "Table initialization failed:",
            error.message
        );

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

}

seedTables();