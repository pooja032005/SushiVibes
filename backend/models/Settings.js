const mongoose = require("mongoose");

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

const settingsSchema = new mongoose.Schema({

    settingsKey: {
        type: String,
        default: "restaurant",
        unique: true,
        immutable: true
    },

    restaurantName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80,
        default: "SushiVibes"
    },

    contactEmail: {
        type: String,
        trim: true,
        lowercase: true,
        maxlength: 100,
        match: /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/,
        default: "contact@example.com"
    },

    contactPhone: {
        type: String,
        trim: true,
        match: /^\d{10}$/,
        default: "0000000000"
    },

    address: {
        type: String,
        trim: true,
        maxlength: 250,
        default: "Restaurant location"
    },

    lunchOpening: {
        type: String,
        match: timePattern,
        default: "12:00"
    },

    lunchClosing: {
        type: String,
        match: timePattern,
        default: "15:00"
    },

    dinnerOpening: {
        type: String,
        match: timePattern,
        default: "18:00"
    },

    dinnerClosing: {
        type: String,
        match: timePattern,
        default: "22:00"
    },

    maximumGuests: {
        type: Number,
        min: 1,
        max: 8,
        validate: Number.isInteger,
        default: 8
    },

    diningDuration: {
        type: Number,
        enum: [30, 60, 90, 120],
        default: 60
    },

    bookingInterval: {
        type: Number,
        enum: [15, 30, 60],
        default: 30
    },

    advanceBookingDays: {
        type: Number,
        min: 1,
        max: 365,
        validate: Number.isInteger,
        default: 30
    },

    onlineReservations: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

module.exports = mongoose.model(
    "Settings",
    settingsSchema
);