const Table = require("../models/Table");

const TableBooking = require("../models/TableBooking");


// ==========================================
// OCCUPANCY CONFIGURATION
// ==========================================

const SLOT_MINUTES = 15;

const SLOT_MS = SLOT_MINUTES * 60 * 1000;

const ALLOWED_DURATIONS = [30, 60, 90, 120];


// ==========================================
// GENERATE DYNAMIC OCCUPANCY SLOTS
// ==========================================

function generateSlots(date, time, durationMinutes = 60) {

    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        typeof time !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    ) {

        throw new Error("Invalid booking date or time.");

    }

    const calendarDate = new Date(
        `${date}T00:00:00Z`
    );

    if (
        Number.isNaN(calendarDate.getTime()) ||
        calendarDate.toISOString().slice(0, 10) !== date
    ) {

        throw new Error("Invalid calendar date.");

    }

    if (!ALLOWED_DURATIONS.includes(durationMinutes)) {

        throw new Error("Invalid dining duration.");

    }

    const start = new Date(
        `${date}T${time}:00+05:30`
    );

    if (Number.isNaN(start.getTime())) {

        throw new Error("Invalid booking date or time.");

    }

    const startTime = start.getTime();

    const endTime =
        startTime + durationMinutes * 60 * 1000;

    const firstSlot =
        Math.floor(startTime / SLOT_MS) * SLOT_MS;

    const slots = [];

    for (
        let current = firstSlot;
        current < endTime;
        current += SLOT_MS
    ) {

        slots.push(new Date(current));

    }

    return slots;

}


// ==========================================
// SMART TABLE ALLOCATION
// ==========================================

async function allocateTable(reservation, session) {

    const duration =
        reservation.durationMinutes ?? 60;

    const slots = generateSlots(

        reservation.reservationDate,

        reservation.reservationTime,

        duration

    );


    // FIND SUITABLE ACTIVE TABLES

    const suitableTables = await Table.find({

        isActive: true,

        capacity: {
            $gte: reservation.guests
        }

    })

        .sort({
            capacity: 1,
            tableNumber: 1
        })

        .session(session);


    // FIND OCCUPIED TABLES

    const occupiedTables = await TableBooking.distinct(

        "table",

        {
            slotStart: {
                $in: slots
            }
        }

    ).session(session);


    const occupiedIds = new Set(

        occupiedTables.map(id => id.toString())

    );


    // SELECT SMALLEST AVAILABLE TABLE

    const selectedTable = suitableTables.find(

        table => !occupiedIds.has(
            table._id.toString()
        )

    );


    if (!selectedTable) {

        const error = new Error(

            "No suitable table is available for the selected dining period."

        );

        error.statusCode = 409;

        throw error;

    }


    // RESERVE ALL OCCUPANCY SLOTS

    await TableBooking.insertMany(

        slots.map(slot => ({

            table: selectedTable._id,

            reservation: reservation._id,

            slotStart: slot

        })),

        {
            session,
            ordered: true
        }

    );


    return selectedTable;

}


// ==========================================
// RELEASE TABLE
// ==========================================

async function releaseTable(reservationId, session) {

    await TableBooking.deleteMany(

        {
            reservation: reservationId
        },

        {
            session
        }

    );

}


// ==========================================
// EXPORT SERVICES
// ==========================================

module.exports = {

    generateSlots,

    allocateTable,

    releaseTable

};