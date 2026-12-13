const { Parser } = require("@json2csv/plainjs");


// PREVENT SPREADSHEET FORMULA INJECTION

function sanitizeValue(value) {

    if (
        typeof value === "string" &&
        /^[\s]*[=+\-@\t\r\n]/.test(value)
    ) {
        return "'" + value;
    }

    return value ?? "";

}


// GENERATE CSV REPORT

function generateCSV(res, filename, rows, fields) {

    const safeRows = rows.map(row => {

        return Object.fromEntries(

            Object.entries(row).map(([key, value]) => [

                key,

                sanitizeValue(value)

            ])

        );

    });

    const parser = new Parser({ fields });

    const csv = parser.parse(safeRows);

    res.setHeader(
        "Content-Type",
        "text/csv; charset=utf-8"
    );

    res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}.csv"`
    );

    res.setHeader("Cache-Control", "no-store");

    res.send("\uFEFF" + csv);

}


module.exports = generateCSV;