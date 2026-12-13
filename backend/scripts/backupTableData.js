require("dotenv").config({
    path: require("path").join(__dirname, "../.env")
});

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const connectDB = require("../config/db");

const Reservation = require("../models/Reservation");
const Table = require("../models/Table");
const TableBooking = require("../models/TableBooking");

async function backupTableData() {

    try {

        await connectDB();

        const reservations = await Reservation.find().lean();

        const tables = await Table.find().lean();

        const tableBookings = await TableBooking.find().lean();

        const backup = {

            database: mongoose.connection.name,

            backupDate: new Date().toISOString(),

            reservations,

            tables,

            tableBookings

        };

        const backupFolder = path.join(
            __dirname,
            "../backups"
        );

        fs.mkdirSync(backupFolder, {
            recursive: true
        });

        const timestamp = new Date()
            .toISOString()
            .replace(/[:.]/g, "-");

        const filePath = path.join(
            backupFolder,
            `table-backup-${timestamp}.json`
        );

        fs.writeFileSync(
            filePath,
            JSON.stringify(backup, null, 2),
            { flag: "wx" }
        );

        console.log("\n================================");
        console.log("BACKUP COMPLETED SUCCESSFULLY");
        console.log("================================");

        console.log("Reservations:", reservations.length);
        console.log("Tables:", tables.length);
        console.log("Table bookings:", tableBookings.length);

        console.log("\nBackup saved at:");
        console.log(filePath);

    } catch (error) {

        console.error("Backup failed:", error.message);

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

}

backupTableData();