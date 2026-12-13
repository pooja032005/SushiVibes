const mongoose = require("mongoose");
const dns = require("node:dns");

if (process.env.NODE_ENV !== "production") {

    dns.setServers([
        "8.8.8.8",
        "8.8.4.4"
    ]);

}

const connectDB = async () => {

    try {

        const mongoURI = process.env.MONGO_URI;

        const databaseName =
            process.env.MONGO_DB_NAME;

        if (!mongoURI) {

            throw new Error(
                "MONGO_URI is missing."
            );

        }

        if (!databaseName) {

            throw new Error(
                "MONGO_DB_NAME is missing."
            );

        }

        console.log(
            "Connecting to MongoDB Atlas..."
        );

        const connection = await mongoose.connect(
            mongoURI,
            {
                dbName: databaseName,

                serverSelectionTimeoutMS: 30000
            }
        );

        console.log(
            "MongoDB connected successfully!"
        );

        console.log(
            `Database: ${connection.connection.name}`
        );

    } catch (error) {

        console.error(
            "MongoDB connection failed:",
            error.name
        );

        process.exit(1);

    }

};

module.exports = connectDB;