const path = require("path");
const fs = require("fs");

require("dotenv").config({
    path: path.join(__dirname, "../.env"),
    quiet: true
});

const tests = [];

function check(name, passed) {

    tests.push({
        Test: name,
        Result: passed ? "PASSED" : "FAILED"
    });

}

const mongoURI = process.env.MONGO_URI || "";
const jwtSecret = process.env.JWT_SECRET || "";

check(
    "Environment file exists",
    fs.existsSync(path.join(__dirname, "../.env"))
);

check(
    "MongoDB URI configured",
    mongoURI.startsWith("mongodb+srv://")
);

check(
    "JWT secret configured",
    jwtSecret.length >= 64
);

check(
    "JWT secret generated in expected hex format",
    /^[a-f0-9]{128}$/i.test(jwtSecret)
);

check(
    "Temporary admin password removed",
    !process.env.ADMIN_PASSWORD
);

check(
    "Backend gitignore exists",
    fs.existsSync(
        path.join(__dirname, "../.gitignore")
    )
);

check(
    "Root gitignore exists",
    fs.existsSync(
        path.join(__dirname, "../../.gitignore")
    )
);

check(
    "Environment template exists",
    fs.existsSync(
        path.join(__dirname, "../.env.example")
    )
);

check(
    "Environment template contains no actual secrets",
    (() => {

        const file = path.join(
            __dirname,
            "../.env.example"
        );

        if (!fs.existsSync(file)) return false;

        const content = fs.readFileSync(file, "utf8");

        return Boolean(
            mongoURI &&
            jwtSecret &&
            !content.includes(mongoURI) &&
            !content.includes(jwtSecret)
        );

    })()
);

console.log("\n================================");
console.log("SUSHIVIBES ENVIRONMENT SECURITY");
console.log("================================\n");

console.table(tests);

const passed = tests.filter(
    test => test.Result === "PASSED"
).length;

console.log("Total tests:", tests.length);
console.log("Passed:", passed);
console.log("Failed:", tests.length - passed);

if (passed === tests.length) {

    console.log("\nALL ENVIRONMENT CHECKS PASSED!");

} else {

    console.log("\nSome checks require attention.");

}

process.exitCode = passed === tests.length ? 0 : 1;