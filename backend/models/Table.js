const mongoose = require("mongoose");

const tableSchema = new mongoose.Schema({

    tableNumber: {

        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true

    },

    capacity: {

        type: Number,
        required: true,
        enum: [2, 4, 6, 8]

    },

    section: {

        type: String,

        required: true,

        enum: [
            "Couple Dining",
            "Family Dining",
            "Group Dining",
            "Premium Dining"
        ]

    },

    isActive: {

        type: Boolean,
        default: true

    }

}, {

    timestamps: true

});

module.exports = mongoose.model(
    "Table",
    tableSchema
);