const API_URL = "http://localhost:5000/api";

const token = process.env.TEST_ADMIN_TOKEN;

if (!token) {
    console.error("TEST_ADMIN_TOKEN is required.");
    process.exit(1);
}

const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
};

const testId = Date.now().toString();

const createdReservations = [];


// GET A FUTURE DATE IN IST

function getTestDate() {

    const date = new Date(
        Date.now() + 2 * 24 * 60 * 60 * 1000
    );

    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(date);

}


// API REQUEST HELPER

async function request(endpoint, method, body) {

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            method,
            headers,
            ...(body
                ? { body: JSON.stringify(body) }
                : {})
        }
    );

    const data = await response.json();

    return {
        status: response.status,
        ok: response.ok,
        data
    };

}


// CREATE TEST RESERVATION

async function createReservation(name, index, date) {

    const result = await request(
        "/reservations",
        "POST",
        {
            fullName: name,
            email: `concurrent${testId}${index}@example.com`,
            phone: "0000000000",
            guests: 8,
            reservationDate: date,
            reservationTime: "19:00",
            specialRequests: "Automated concurrency test"
        }
    );

    if (!result.ok) {
        throw new Error(
            result.data.message ||
            "Reservation creation failed"
        );
    }

    return result;

}


// MAIN TEST

async function runTest() {

    let passed = false;

    try {

        const date = getTestDate();

        console.log("\n================================");
        console.log("SUSHIVIBES CONCURRENCY TEST");
        console.log("================================");

        console.log("Test date:", date);
        console.log("Booking time: 19:00");
        console.log("Guests per booking: 8");


        // CHECK TABLE AVAILABILITY

        const availability = await request(
            `/tables/availability?date=${date}&time=19:00`,
            "GET"
        );

        if (!availability.ok) {
            throw new Error("Unable to check availability.");
        }

        const eligibleTables =
            availability.data.tables.filter(table =>
                table.status === "Available" &&
                table.capacity >= 8
            );

        console.log(
            "\nEligible available tables:",
            eligibleTables.length
        );

        if (
            eligibleTables.length === 0 ||
            availability.data.durationMinutes !== 90 ||
            !availability.data.isScheduledBookingTime ||
            !availability.data.onlineReservations
        ) {
            throw new Error(
                "Test requires available 8-seat tables, " +
                "90-minute duration and an enabled 19:00 slot."
            );
        }

        const expectedConfirmations = eligibleTables.length;

        const totalTestReservations = expectedConfirmations + 1;

        console.log(
            "Expected confirmations:",
            expectedConfirmations
        );

        console.log(
            "Total test reservations:",
            totalTestReservations
        );

        // CREATE DYNAMIC NUMBER OF PENDING RESERVATIONS

        const names = Array.from(
            { length: totalTestReservations },
            (_, index) =>
                `Concurrent ${String.fromCharCode(65 + index)}`
        );

        for (let i = 0; i < names.length; i++) {

            await createReservation(
                names[i],
                i,
                date
            );

            const result = await request(
                "/reservations",
                "GET"
            );

            const reservations =
                result.data.reservations;

            if (!result.ok || !Array.isArray(reservations)) {
                throw new Error(
                    "Unable to retrieve test reservations."
                );
            }

            const reservation = reservations.find(item =>
                item.email ===
                `concurrent${testId}${i}@example.com`
            );

            if (!reservation) {
                throw new Error(
                    "Test reservation not found."
                );
            }

            createdReservations.push(reservation._id);

            console.log(
                "Created:",
                names[i],
                reservation._id
            );

        }


        // SIMULTANEOUS CONFIRMATION REQUESTS

        console.log(
            "\nSending simultaneous confirmation requests..."
        );

        const results = await Promise.allSettled(

            createdReservations.map(id =>
                request(
                    `/reservations/${id}/status`,
                    "PATCH",
                    {
                        status: "Confirmed"
                    }
                )
            )

        );

        console.table(
            results.map((result, index) => ({
                customer: names[index],
                status: result.status === "fulfilled"
                    ? result.value.status
                    : "Request error",
                message: result.status === "fulfilled"
                    ? result.value.data.message
                    : result.reason.message
            }))
        );


        // VERIFY ACTUAL DATABASE RESULTS THROUGH API

        const finalResult = await request(
            "/reservations",
            "GET"
        );

        if (!finalResult.ok) {
            throw new Error(
                "Unable to verify final reservations."
            );
        }

        const testReservations =
            finalResult.data.reservations.filter(item =>
                createdReservations.includes(item._id)
            );

        const confirmed = testReservations.filter(
            item => item.status === "Confirmed"
        );

        const tableIds = confirmed.map(item =>
            typeof item.assignedTable === "object"
                ? item.assignedTable?._id
                : item.assignedTable
        );

        const uniqueTables = new Set(tableIds);

        console.log(
            "\nConfirmed reservations:",
            confirmed.length
        );

        console.log(
            "Unique assigned tables:",
            uniqueTables.size
        );

        console.table(
            testReservations.map(item => ({
                customer: item.fullName,
                status: item.status,
                table: item.assignedTable?.tableNumber || "-"
            }))
        );

        passed =
            confirmed.length === expectedConfirmations &&
            testReservations.length === totalTestReservations &&
            tableIds.every(Boolean) &&
            uniqueTables.size === expectedConfirmations &&
            testReservations.filter(
                item => item.status === "Pending"
            ).length === 1;

        console.log(
            passed
                ? "\nCONCURRENCY TEST: PASSED"
                : "\nCONCURRENCY TEST: FAILED"
        );

    } catch (error) {

        console.error(
            "\nTest error:",
            error.message
        );

    } finally {

        // CLEAN UP TEST RESERVATIONS

        console.log("\nCleaning up test reservations...");

        try {

            const result = await request(
                "/reservations",
                "GET"
            );

            if (!result.ok) {
                throw new Error("Cleanup lookup failed.");
            }

            const reservations =
                result.data.reservations.filter(item =>
                    item.email.startsWith(
                        `concurrent${testId}`
                    )
                );

            for (const reservation of reservations) {

                const status =
                    reservation.status === "Confirmed"
                        ? "Cancelled"
                        : reservation.status === "Pending"
                            ? "Rejected"
                            : null;

                if (!status) continue;

                const cleanup = await request(
                    `/reservations/${reservation._id}/status`,
                    "PATCH",
                    { status }
                );

                console.log(
                    reservation.fullName,
                    cleanup.ok
                        ? status
                        : "Cleanup failed"
                );

                if (!cleanup.ok) passed = false;

            }

        } catch (error) {

            console.error(
                "Cleanup error:",
                error.message
            );

            passed = false;

        }

        process.exitCode = passed ? 0 : 1;

    }

}

runTest();