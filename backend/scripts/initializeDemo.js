
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dns = require("node:dns");

const Table = require("../models/Table");
const TableBooking = require("../models/TableBooking");
const Admin = require("../models/Admin");
const Settings = require("../models/Settings");
const Reservation = require("../models/Reservation");

const DEMO_DATABASE = "sushivibes_demo";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

// RESTAURANT TABLE CONFIGURATION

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

async function initializeDemo() {

    try {

        console.log("\n====================================");
        console.log("SUSHIVIBES DEMO INITIALIZATION");
        console.log("====================================\n");

        // DATABASE SAFETY CHECK

        if (process.env.MONGO_DB_NAME !== DEMO_DATABASE) {

            throw new Error(
                "Safety check failed: demo database required."
            );

        }

        if (!process.env.MONGO_URI) {

            throw new Error("MongoDB URI is missing.");

        }

        const username = process.env.ADMIN_USERNAME;
        const email = process.env.ADMIN_EMAIL;
        const password = process.env.ADMIN_PASSWORD;

        // VALIDATE ADMIN CREDENTIALS

        if (!username || !email || !password) {

            throw new Error("Demo admin credentials are missing.");

        }

        if (!/^[a-z0-9_]{4,30}$/.test(username)) {

            throw new Error("Invalid admin username.");

        }

        if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) {

            throw new Error("Invalid admin email.");

        }

        if (
            password.length < 12 ||
            Buffer.byteLength(password, "utf8") > 72 ||
            !/[A-Z]/.test(password) ||
            !/[a-z]/.test(password) ||
            !/[0-9]/.test(password) ||
            !/[^A-Za-z0-9\s]/.test(password)
        ) {

            throw new Error(
                "Admin password does not meet security requirements."
            );

        }

        // CONNECT EXCLUSIVELY TO DEMO DATABASE

        await mongoose.connect(process.env.MONGO_URI, {

            dbName: DEMO_DATABASE,

            serverSelectionTimeoutMS: 30000,

            autoCreate: false,

            autoIndex: false

        });

        if (mongoose.connection.name !== DEMO_DATABASE) {

            throw new Error("Incorrect database connection.");

        }

        console.log("Connected to:", mongoose.connection.name);

        // VERIFY NO EXISTING CUSTOMER DATA

        const reservationCount =
            await Reservation.countDocuments();

        const bookingCount =
            await TableBooking.countDocuments();

        if (reservationCount !== 0 || bookingCount !== 0) {

            throw new Error(
                "Demo database already contains booking records. Initialization stopped."
            );

        }

        // CREATE REQUIRED COLLECTIONS AND INDEXES

        const models = [
            Table,
            TableBooking,
            Admin,
            Settings,
            Reservation
        ];

        for (const Model of models) {

            await Model.createCollection();
            await Model.createIndexes();

        }

        // INITIALIZE TABLES

        for (const table of tables) {

            await Table.updateOne(

                { tableNumber: table.tableNumber },

                {
                    $setOnInsert: {
                        ...table,
                        isActive: true
                    }
                },

                {
                    upsert: true,
                    runValidators: true
                }

            );

        }

        console.log("Restaurant tables initialized.");

        // INITIALIZE RESTAURANT SETTINGS

        await Settings.updateOne(

            { settingsKey: "restaurant" },

            {
                $setOnInsert: {

                    settingsKey: "restaurant",

                    restaurantName: "SushiVibes",

                    contactEmail: "contact@example.com",

                    contactPhone: "0000000000",

                    address: "Demo restaurant location",

                    lunchOpening: "12:00",

                    lunchClosing: "15:00",

                    dinnerOpening: "18:00",

                    dinnerClosing: "22:00",

                    maximumGuests: 8,

                    diningDuration: 60,

                    bookingInterval: 30,

                    advanceBookingDays: 30,

                    onlineReservations: true

                }
            },

            {
                upsert: true,
                runValidators: true
            }

        );

        console.log("Restaurant settings initialized.");

        // CREATE DEMO ADMIN

        const existingAdmin = await Admin.findOne({

            $or: [
                { username: username },
                { email: email.trim().toLowerCase() }
            ]

        });

        if (!existingAdmin) {

            const hashedPassword =
                await bcrypt.hash(password, 12);

            await Admin.create({

                username,

                email,

                password: hashedPassword,

                role: "admin",

                isActive: true

            });

            console.log("Demo administrator created.");

        } else {

            console.log(
                "Administrator already exists. Password unchanged."
            );

        }

        // FINAL VERIFICATION

        const savedTables = await Table.find()
            .sort({ tableNumber: 1 })
            .lean();

        const totalSeats = savedTables.reduce(
            (sum, table) => sum + table.capacity,
            0
        );

        const adminCount = await Admin.countDocuments();

        const settingsCount = await Settings.countDocuments();

        const finalReservations =
            await Reservation.countDocuments();

        const finalBookings =
            await TableBooking.countDocuments();

        console.table(savedTables.map(table => ({

            Table: table.tableNumber,

            Capacity: table.capacity,

            Section: table.section,

            Active: table.isActive

        })));

        console.log("\n====================================");
        console.log("DEMO DATABASE SUMMARY");
        console.log("====================================");

        console.log("Database:", mongoose.connection.name);
        console.log("Total Tables:", savedTables.length);
        console.log("Total Seats:", totalSeats);
        console.log("Administrators:", adminCount);
        console.log("Restaurant Settings:", settingsCount);
        console.log("Reservations:", finalReservations);
        console.log("Table Bookings:", finalBookings);

        if (
            savedTables.length !== 12 ||
            totalSeats !== 54 ||
            adminCount !== 1 ||
            settingsCount !== 1 ||
            finalReservations !== 0 ||
            finalBookings !== 0
        ) {

            throw new Error(
                "Final database verification failed."
            );

        }

        console.log("\nDEMO INITIALIZATION PASSED");

    } catch (error) {

        console.error("Initialization failed:", error.name);

        if (error.code !== undefined) {

            console.error("Error code:", error.code);

        }

        if (error.name === "Error") {

            console.error(error.message);

        }

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

}

initializeDemo();
