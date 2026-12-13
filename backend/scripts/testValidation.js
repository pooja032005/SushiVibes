const API_URL = "http://localhost:5000/api";

function getFutureDate(days) {

    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(
        new Date(Date.now() + days * 86400000)
    );

}

async function runTests() {

    const response = await fetch(
        `${API_URL}/settings/public`
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error("Unable to load restaurant settings.");
    }

    const settings = result.settings;

    if (
        !settings ||
        !settings.onlineReservations ||
        !settings.timeSlots?.length
    ) {
        throw new Error(
            "Enable online reservations and configure booking slots."
        );
    }

    const validReservation = {

        fullName: "Validation Test",
        email: "validation@example.com",
        phone: "0000000000",
        guests: 1,
        reservationDate: getFutureDate(1),
        reservationTime: settings.timeSlots[0],
        specialRequests: ""

    };

    const tests = [

        {
            name: "Empty customer name",
            changes: { fullName: "" }
        },

        {
            name: "Numbers in customer name",
            changes: { fullName: "Customer123" }
        },

        {
            name: "Name exceeds character limit",
            changes: { fullName: "A".repeat(16) }
        },

        {
            name: "Invalid email address",
            changes: { email: "invalid-email" }
        },

        {
            name: "Phone contains letters",
            changes: { phone: "abcdefghij" }
        },

        {
            name: "Phone contains only 5 digits",
            changes: { phone: "12345" }
        },

        {
            name: "Phone exceeds 10 digits",
            changes: { phone: "12345678901" }
        },

        {
            name: "Zero guests",
            changes: { guests: 0 }
        },

        {
            name: "Negative guests",
            changes: { guests: -2 }
        },

        {
            name: "Exceeds maximum guests",
            changes: {
                guests: settings.maximumGuests + 1
            }
        },

        {
            name: "Fractional guest count",
            changes: { guests: 2.5 }
        },

        {
            name: "Invalid date format",
            changes: { reservationDate: "invalid-date" }
        },

        {
            name: "Impossible calendar date",
            changes: { reservationDate: "2027-02-30" }
        },

        {
            name: "Past reservation date",
            changes: { reservationDate: "2020-01-01" }
        },

        {
            name: "Exceeds advance booking limit",
            changes: {
                reservationDate: getFutureDate(
                    settings.advanceBookingDays + 1
                )
            }
        },

        {
            name: "Invalid reservation time",
            changes: { reservationTime: "25:00" }
        },

        {
            name: "Outside configured booking slots",
            changes: {
                reservationTime: Array.from(
                    { length: 1440 },
                    (_, i) =>
                        `${String(Math.floor(i / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}`
                ).find(time =>
                    !settings.timeSlots.includes(time)
                )
            }
        },

        {
            name: "Special requests exceed limit",
            changes: {
                specialRequests: "A".repeat(201)
            }
        },

        {
            name: "Invalid email object",
            changes: {
                email: { $ne: null }
            }
        },

        {
            name: "Invalid guest object",
            changes: {
                guests: { $gt: 0 }
            }
        }

    ];

    const results = [];

    console.log("\n================================");
    console.log("SUSHIVIBES INPUT VALIDATION TEST");
    console.log("================================\n");

    for (const test of tests) {

        try {

            const response = await fetch(
                `${API_URL}/reservations`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        ...validReservation,
                        ...test.changes
                    })
                }
            );

            const data = await response.json()
                .catch(() => ({}));

            const passed =
                response.status === 400 &&
                data.success === false;

            results.push({
                Test: test.name,
                Status: response.status,
                Result: passed ? "PASSED" : "FAILED"
            });

            if (!passed) {

                console.log(
                    "\nUnexpected result:",
                    test.name,
                    data
                );

            }

        } catch (error) {

            results.push({
                Test: test.name,
                Status: "ERROR",
                Result: "FAILED"
            });

        }

    }

    console.table(results);

    const passed = results.filter(
        item => item.Result === "PASSED"
    ).length;

    const failed = results.length - passed;

    console.log("\n================================");
    console.log("Total tests:", results.length);
    console.log("Passed:", passed);
    console.log("Failed:", failed);
    console.log("================================");

    if (failed === 0) {

        console.log(
            "\nALL VALIDATION TESTS PASSED!"
        );

    } else {

        console.log(
            "\nSome validation tests require attention."
        );

    }

    process.exitCode = failed === 0 ? 0 : 1;

}

runTests().catch(error => {

    console.error("Test error:", error.message);

    process.exitCode = 1;

});