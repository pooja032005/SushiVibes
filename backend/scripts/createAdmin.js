require("dotenv").config({
    path: require("path").join(__dirname, "../.env")
});

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");
const Admin = require("../models/Admin");

const createAdmin = async () => {

    try {

        const username = process.env.ADMIN_USERNAME;
        const email = process.env.ADMIN_EMAIL;
        const password = process.env.ADMIN_PASSWORD;

        if (!username || !email || !password) {
            throw new Error("Admin credentials are missing in .env");
        }

        if (
            password.length < 12 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            throw new Error(
                "Password must contain at least 12 characters and at most 72 bytes"
            );
        }

        await connectDB();

        const existingAdmin = await Admin.findOne({
            $or: [
                { username: username.trim().toLowerCase() },
                { email: email.trim().toLowerCase() }
            ]
        });

        if (existingAdmin) {

            console.log("Admin account already exists!");

            return;

        }

        const hashedPassword = await bcrypt.hash(
            password,
            12
        );

        await Admin.create({

            username,

            email,

            password: hashedPassword,

            role: "admin",

            isActive: true

        });

        console.log("Admin account created successfully!");
        console.log(`Username: ${username}`);

    } catch (error) {

        console.error("Admin creation failed:", error.message);

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

};

createAdmin();