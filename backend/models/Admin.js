const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema({

    username: {
        type: String,
        required: [true, "Username is required"],
        unique: true,
        trim: true,
        lowercase: true,
        minlength: 4,
        maxlength: 30,
        match: /^[a-z0-9_]+$/
    },

    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true,
        trim: true,
        lowercase: true,
        match: /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/
    },

    password: {
        type: String,
        required: [true, "Password is required"],
        select: false
    },

    role: {
        type: String,
        enum: ["admin"],
        default: "admin"
    },

    isActive: {
        type: Boolean,
        default: true
    },

    tokenVersion: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isInteger
    },

    passwordChangedAt: {
        type: Date,
        default: null
    }

}, {
    timestamps: true
});

module.exports = mongoose.model(
    "Admin",
    adminSchema
);