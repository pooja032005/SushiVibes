// ==========================================
// SUSHIVIBES SECURITY HEADER TESTING
// ==========================================

const API_URL = "http://localhost:5000";

async function runTests() {

    const response = await fetch(
        `${API_URL}/api/health`,
        {
            headers: {
                Origin: "http://127.0.0.1:5500"
            }
        }
    );

    const headers = response.headers;

    const tests = [];

    function check(name, passed) {

        tests.push({

            Test: name,

            Result: passed ? "PASSED" : "FAILED"

        });

    }

    check(
        "API health check",
        response.status === 200
    );

    check(
        "Content Security Policy enabled",
        headers.get("content-security-policy")
            ?.includes("default-src 'none'")
    );

    check(
        "Clickjacking protection",
        headers.get("x-frame-options") === "DENY"
    );

    check(
        "MIME sniffing protection",
        headers.get("x-content-type-options")
            === "nosniff"
    );

    check(
        "Referrer protection",
        headers.get("referrer-policy")
            === "no-referrer"
    );

    check(
        "Express identification hidden",
        !headers.has("x-powered-by")
    );

    check(
        "Cross-origin resource policy",
        headers.get("cross-origin-resource-policy")
            === "cross-origin"
    );

    check(
        "Restricted CORS preserved",
        headers.get("access-control-allow-origin")
            === "http://127.0.0.1:5500"
    );

    check(
        "DNS prefetch disabled",
        headers.get("x-dns-prefetch-control")
            === "off"
    );

    check(
        "HSTS disabled in local development",
        !headers.has("strict-transport-security")
    );

    console.log(
        "\n===================================="
    );

    console.log(
        "SUSHIVIBES SECURITY HEADER TESTS"
    );

    console.log(
        "====================================\n"
    );

    console.table(tests);

    const passed = tests.filter(
        test => test.Result === "PASSED"
    ).length;

    console.log("Total tests:", tests.length);

    console.log("Passed:", passed);

    console.log("Failed:", tests.length - passed);

    if (passed === tests.length) {

        console.log(
            "\nALL SECURITY HEADER TESTS PASSED!"
        );

    } else {

        console.log(
            "\nSome security checks require attention."
        );

    }

    process.exitCode =
        passed === tests.length ? 0 : 1;

}

runTests().catch(error => {

    console.error(
        "Security testing failed:",
        error.message
    );

    process.exitCode = 1;

});