const PDFDocument = require("pdfkit");


function generatePDF(res, options) {

    const {
        title,
        filename,
        period,
        summary,
        columns,
        rows
    } = options;


    const doc = new PDFDocument({

        size: "A4",

        layout: "landscape",

        margin: 40,

        bufferPages: true

    });


    res.setHeader(
        "Content-Type",
        "application/pdf"
    );

    res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}.pdf"`
    );

    res.setHeader("Cache-Control", "no-store");

    doc.on("error", error => {

        console.error("PDF generation error:", error);

        res.destroy(error);

    });

    doc.pipe(res);


    const gold = "#A5814D";

    const green = "#1B3026";

    const muted = "#666666";

    const left = 40;

    const width = doc.page.width - 80;

    const bottom = doc.page.height - 65;


    // REPORT HEADER

    function drawHeader() {

        doc.rect(0, 0, doc.page.width, 100)
            .fill(green);

        doc.font("Helvetica-Bold")
            .fontSize(25)
            .fillColor("#FFFFFF")
            .text("SUSHIVIBES.", left, 22);

        doc.font("Helvetica")
            .fontSize(10)
            .fillColor("#D9C39E")
            .text(
                "RESTAURANT MANAGEMENT & BUSINESS INTELLIGENCE",
                left,
                57
            );

        doc.fontSize(9)
            .text(
                "CONFIDENTIAL - INTERNAL USE",
                left,
                75
            );

        doc.y = 120;

    }


    drawHeader();


    // REPORT TITLE

    doc.font("Helvetica-Bold")
        .fontSize(22)
        .fillColor(green)
        .text(title);

    doc.moveDown(0.5);

    doc.font("Helvetica")
        .fontSize(10)
        .fillColor(muted)
        .text(`Reporting Period: ${period}`);

    doc.text(
        "Generated: " +
        new Date().toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata"
        }) + " IST"
    );

    doc.moveDown(1.5);


    // SUMMARY STATISTICS

    doc.font("Helvetica-Bold")
        .fontSize(13)
        .fillColor(gold)
        .text("REPORT SUMMARY");

    doc.moveDown(0.5);

    Object.entries(summary).forEach(([label, value]) => {

        doc.font("Helvetica")
            .fontSize(10)
            .fillColor(green)
            .text(`${label}: ${value}`);

    });

    doc.moveDown(1.5);


    // TABLE SETTINGS

    const columnWidth = width / columns.length;

    function drawTableHeader(y) {

        doc.rect(left, y, width, 28)
            .fill(green);

        columns.forEach((column, index) => {

            doc.font("Helvetica-Bold")
                .fontSize(9)
                .fillColor("#FFFFFF")
                .text(
                    column.label,
                    left + index * columnWidth + 6,
                    y + 8,
                    {
                        width: columnWidth - 12,
                        height: 18,
                        ellipsis: true
                    }
                );

        });

        return y + 28;

    }


    let y = doc.y;

    if (y + 60 > bottom) {

        doc.addPage();

        drawHeader();

        y = doc.y;

    }

    y = drawTableHeader(y);


    // TABLE RECORDS

    rows.forEach((row, index) => {

        doc.font("Helvetica").fontSize(9);

        const values = columns.map(column =>
            String(row[column.key] ?? "-")
        );

        const heights = values.map(value =>

            doc.heightOfString(value, {
                width: columnWidth - 12
            })

        );

        const rowHeight = Math.min(
            150,
            Math.max(28, ...heights.map(h => h + 12))
        );


        // AUTOMATIC PAGINATION

        if (y + rowHeight > bottom) {

            doc.addPage();

            drawHeader();

            y = drawTableHeader(doc.y);

        }


        // ALTERNATING ROW COLORS

        doc.rect(left, y, width, rowHeight)
            .fill(
                index % 2 === 0
                    ? "#F0F4F1"
                    : "#FFFFFF"
            );


        values.forEach((value, columnIndex) => {

            doc.font("Helvetica")
                .fontSize(9)
                .fillColor(green)
                .text(
                    value,
                    left + columnIndex * columnWidth + 6,
                    y + 6,
                    {
                        width: columnWidth - 12,
                        height: rowHeight - 12,
                        ellipsis: true
                    }
                );

        });

        y += rowHeight;

    });


    if (!rows.length) {

        doc.font("Helvetica")
            .fontSize(11)
            .fillColor(muted)
            .text(
                "No records found for the selected period.",
                left,
                y + 15
            );

    }


    // PAGE NUMBERS AND FOOTER

    const pages = doc.bufferedPageRange();

    for (
        let i = pages.start;
        i < pages.start + pages.count;
        i++
    ) {

        doc.switchToPage(i);

        const footerY =
        doc.page.height - doc.page.margins.bottom - 15;
        
        doc.moveTo(left, footerY - 8)
            .lineTo(left + width, footerY - 8)
            .strokeColor(gold)
            .stroke();

        doc.font("Helvetica")
            .fontSize(9)
            .fillColor(muted)
            .text(
                `SushiVibes | Internal Business Report | Page ${i - pages.start + 1} of ${pages.count}`,
                left,
                footerY,
                {
                    width,
                    align: "center",
                    lineBreak: false
                }
            );

    }

    doc.end();

}


module.exports = generatePDF;