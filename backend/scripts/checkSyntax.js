const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.join(__dirname, "..");

const ignoredFolders = new Set([
    "node_modules",
    "backups",
    ".git",
    "coverage"
]);

const files = [];

function scanDirectory(directory) {

    const entries = fs.readdirSync(directory, {
        withFileTypes: true
    });

    for (const entry of entries) {

        const fullPath = path.join(
            directory,
            entry.name
        );

        if (entry.isDirectory()) {

            if (!ignoredFolders.has(entry.name)) {
                scanDirectory(fullPath);
            }

        } else if (
            entry.isFile() &&
            entry.name.endsWith(".js")
        ) {

            files.push(fullPath);

        }

    }

}

scanDirectory(root);

let passed = 0;
let failed = 0;

console.log("\nSUSHIVIBES BACKEND SYNTAX CHECK\n");

for (const file of files) {

    const result = spawnSync(
        process.execPath,
        ["--check", file],
        { encoding: "utf8" }
    );

    const relativePath = path.relative(root, file);

    if (result.status === 0) {

        console.log("PASSED:", relativePath);
        passed++;

    } else {

        console.log("FAILED:", relativePath);

        console.error(
            result.stderr ||
            result.error?.message ||
            "Unknown syntax check error"
        );

        failed++;

    }

}

console.log("\n============================");
console.log("Total files:", files.length);
console.log("Passed:", passed);
console.log("Failed:", failed);
console.log("============================");

if (failed === 0) {

    console.log("\nALL SYNTAX CHECKS PASSED!");

}

process.exitCode = failed === 0 ? 0 : 1;