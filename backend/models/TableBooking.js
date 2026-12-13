const mongoose = require("mongoose");

const tableBookingSchema = new mongoose.Schema({

    table: {

        type: mongoose.Schema.Types.ObjectId,
        ref: "Table",
        required: true

    },

    reservation: {

        type: mongoose.Schema.Types.ObjectId,
        ref: "Reservation",
        required: true

    },

    slotStart: {

        type: Date,
        required: true

    }

}, {

    timestamps: true

});


// Prevent two reservations from occupying
// the same table during the same time slot

tableBookingSchema.index(

    {
        table: 1,
        slotStart: 1
    },

    {
        unique: true
    }

);


tableBookingSchema.index({

    reservation: 1

});


module.exports = mongoose.model(
    "TableBooking",
    tableBookingSchema
);