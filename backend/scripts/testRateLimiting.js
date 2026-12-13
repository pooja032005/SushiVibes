// ==========================================
// SUSHIVIBES RATE LIMITING TEST
// ==========================================

const API_URL = "http://localhost:5000/api";

async function runTests() {

    const results = [];

    console.log(
        "\nSUSHIVIBES RATE LIMITING TEST\n"
    );

    for (let i = 1; i <= 11; i++) {

        const response = await fetch(
            `${API_URL}/reservations`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    fullName: "",

                    email: "invalid",

                    phone: "",

                    guests: 0

                })
            }
        );

        const expected = i <= 10 ? 400 : 429;

        const result = await response.json();

        results.push({

            Request: i,

            Expected: expected,

            Actual: response.status,

            Result: response.status === expected
                ? "PASSED"
                : "FAILED"

        });

        if (response.status === 429) {

            console.log(
                "Rate limit response:",
                result.message
            );

            console.log(
                "Retry-After:",
                response.headers.get("retry-after")
            );

        }

    }

    console.table(results);

    const passed = results.filter(
        item => item.Result === "PASSED"
    ).length;

    console.log("Total tests:", results.length);

    console.log("Passed:", passed);

    console.log("Failed:", results.length - passed);

    if (passed === results.length) {

        console.log(
            "\nALL RATE LIMITING TESTS PASSED!"
        );

    } else {

        console.log(
            "\nSome rate limiting tests failed."
        );

    }

    process.exitCode =
        passed === results.length ? 0 : 1;

}

runTests().catch(error => {

    console.error(
        "Rate limiting test failed:",
        error.message
    );

    process.exitCode = 1;

});