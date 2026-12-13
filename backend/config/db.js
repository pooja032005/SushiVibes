const mongoose = require("mongoose");
const dns = require("node:dns");

// Configure Google DNS
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const connectDB = async () => {

    try {

        const mongoURI = process.env.MONGO_URI;

        if (!mongoURI) {
            throw new Error("MONGO_URI is missing");
        }

        console.log("Connecting to MongoDB Atlas...");

        const connection = await mongoose.connect(
            mongoURI,
            {
                dbName: "sushivibes",
                serverSelectionTimeoutMS: 30000
            }
        );

        console.log("MongoDB connected successfully!");

        console.log(
            `Database: ${connection.connection.name}`
        );

    } catch (error) {

        console.error(
            "MongoDB Connection Error:",
            error.message
        );

        process.exit(1);

    }

};

module.exports = connectDB;