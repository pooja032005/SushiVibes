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

async function verifyTableBookings() {

    try {

        await connectDB();

        const reservation = await Reservation.findOne({
            email: "dining@example.com"
        })
            .sort({ createdAt: -1 })
            .populate("assignedTable");

        if (!reservation) {

            throw new Error("Test reservation not found.");

        }

        const bookings = await TableBooking.find({
            reservation: reservation._id
        }).sort({ slotStart: 1 });

        const expectedSlots =
            reservation.status === "Confirmed"
                ? generateSlots(
                    reservation.reservationDate,
                    reservation.reservationTime,
                    reservation.durationMinutes ?? 60
                )
                : [];

        console.log("\n================================");
        console.log("TABLE OCCUPANCY VERIFICATION");
        console.log("================================");

        console.log("Customer:", reservation.fullName);
        console.log("Status:", reservation.status);
        console.log("Guests:", reservation.guests);
        console.log("Date:", reservation.reservationDate);
        console.log("Time:", reservation.reservationTime);
        console.log("Duration:", reservation.durationMinutes);

        console.log(
            "Assigned table:",
            reservation.assignedTable?.tableNumber || "None"
        );

        console.log("Expected slots:", expectedSlots.length);
        console.log("Actual slots:", bookings.length);

        console.log("\nOCCUPANCY SLOTS:");

        bookings.forEach((booking, index) => {

            console.log(
                index + 1,
                booking.slotStart.toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata"
                })
            );

        });

        const valid =
            bookings.length === expectedSlots.length &&
            bookings.every((booking, index) =>
                booking.slotStart.getTime() ===
                    expectedSlots[index].getTime() &&
                booking.table.toString() ===
                    reservation.assignedTable?._id.toString()
            );

        console.log(
            "\nVerification:",
            valid ? "PASSED" : "FAILED"
        );

        if (!valid) process.exitCode = 1;

    } catch (error) {

        console.error("Verification failed:", error.message);

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

}

verifyTableBookings();