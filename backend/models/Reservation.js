const mongoose = require("mongoose");

const reservationSchema = new mongoose.Schema({

    fullName: {
        type: String,
        required: [true, "Full name is required"],
        trim: true,
        maxlength: [15, "Name cannot exceed 15 characters"],
        match: [
            /^[A-Za-z]+( [A-Za-z]+)*$/,
            "Name must contain only alphabets and spaces"
        ]
    },

    email: {
        type: String,
        required: [true, "Email is required"],
        trim: true,
        lowercase: true,
        maxlength: 100,
        match: [
            /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/,
            "Please enter a valid email address"
        ]
    },

    phone: {
        type: String,
        required: [true, "Phone number is required"],
        match: [
            /^[0-9]{10}$/,
            "Phone number must contain exactly 10 digits"
        ]
    },

    guests: {
        type: Number,
        required: [true, "Number of guests is required"],
        min: 1,
        max: 8,
        validate: {
            validator: Number.isInteger,
            message: "Guest count must be a whole number"
        }
    },

    reservationDate: {
        type: String,
        required: [true, "Reservation date is required"],
        match: /^\d{4}-\d{2}-\d{2}$/
    },

    reservationTime: {
    type: String,
    required: [true, "Reservation time is required"],
    match: [
        /^([01]\d|2[0-3]):[0-5]\d$/,
        "Invalid reservation time"
    ]
},

    specialRequests: {
        type: String,
        trim: true,
        maxlength: [200, "Maximum 200 characters allowed"],
        default: ""
    },

    assignedTable: {

    type: mongoose.Schema.Types.ObjectId,

    ref: "Table",

    default: null

},

durationMinutes: {
    type: Number,
    enum: [30, 60, 90, 120],
    default: 60
},

    status: {
        type: String,
        enum: [
            "Pending",
            "Confirmed",
            "Rejected",
            "Cancelled"
        ],
        default: "Pending"
    }

}, {
    timestamps: true
});

module.exports = mongoose.model(
    "Reservation",
    reservationSchema
);