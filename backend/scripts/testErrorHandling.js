// ==========================================
// SUSHIVIBES ERROR HANDLING TESTS
// ==========================================

const API_URL = "http://localhost:5000/api";

async function runTests() {

    const results = [];

    async function test(
        name,
        endpoint,
        options,
        expectedStatus
    ) {

        const response = await fetch(
            `${API_URL}${endpoint}`,
            options
        );

        const contentType =
            response.headers.get("content-type") || "";

        let body = {};

        if (contentType.includes("application/json")) {

            body = await response.json();

        } else {

            await response.text();

        }

        const validResponse =

            contentType.includes("application/json") &&

            body.success === (expectedStatus === 200) &&

            !Object.hasOwn(body, "stack") &&

            !Object.hasOwn(body, "error") &&

            (
                expectedStatus === 200 ||
                typeof body.message === "string"
            );

        results.push({

            Test: name,

            Expected: expectedStatus,

            Actual: response.status,

            Result:
                response.status === expectedStatus &&
                validResponse
                    ? "PASSED"
                    : "FAILED"

        });

    }


    // Test 1: Healthy backend

    await test(

        "Health endpoint",

        "/health",

        {},

        200

    );


    // Test 2: Unknown endpoint

    await test(

        "Unknown endpoint",

        "/unknown",

        {},

        404

    );


    // Test 3: Invalid JSON

    await test(

        "Malformed JSON",

        "/reservations",

        {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: '{"fullName":'

        },

        400

    );


    // Test 4: Oversized request body

    await test(

        "Oversized request body",

        "/reservations",

        {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                specialRequests: "A".repeat(12000)

            })

        },

        413

    );


    // Test 5: Unauthorized browser origin

    await test(

        "Unapproved CORS origin",

        "/health",

        {

            headers: {

                Origin: "https://unapproved.example"

            }

        },

        403

    );


    // Test 6: Missing authentication

    await test(

        "Missing admin token",

        "/admin/dashboard",

        {},

        401

    );


    // Test 7: Invalid authentication token

    await test(

        "Invalid admin token",

        "/admin/dashboard",

        {

            headers: {

                Authorization: "Bearer invalid-token"

            }

        },

        401

    );


    // Test 8: Invalid reservation data

    await test(

        "Invalid reservation data",

        "/reservations",

        {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                fullName: "",

                email: "invalid-email",

                phone: "",

                guests: 0

            })

        },

        400

    );


    // Display results

    console.log(
        "\n===================================="
    );

    console.log(
        "SUSHIVIBES ERROR HANDLING TESTS"
    );

    console.log(
        "====================================\n"
    );

    console.table(results);

    const passed = results.filter(
        item => item.Result === "PASSED"
    ).length;

    console.log("Total tests:", results.length);

    console.log("Passed:", passed);

    console.log("Failed:", results.length - passed);

    if (passed === results.length) {

        console.log(
            "\nALL ERROR HANDLING TESTS PASSED!"
        );

    } else {

        console.log(
            "\nSome error handling tests require attention."
        );

    }

    process.exitCode =
        passed === results.length ? 0 : 1;

}

runTests().catch(error => {

    console.error(
        "Testing failed:",
        error.message
    );

    process.exitCode = 1;

});