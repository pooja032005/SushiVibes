// ==========================================
// SUSHIVIBES REPORT MANAGEMENT
// ==========================================

const API_URL = window.SUSHI_CONFIG.API_URL;

const token = sessionStorage.getItem("sushiAdminToken");

const pageStatus = document.getElementById("pageStatus");
const pageContent = document.getElementById("pageContent");

const reportForm = document.getElementById("reportForm");

const reportType = document.getElementById("reportType");
const startDate = document.getElementById("startDate");
const endDate = document.getElementById("endDate");
const statusFilter = document.getElementById("statusFilter");

const generateButton = document.getElementById("generateButton");
const resetButton = document.getElementById("resetButton");

const downloadPDF = document.getElementById("downloadPDF");
const downloadCSV = document.getElementById("downloadCSV");

const reportMessage = document.getElementById("reportMessage");

const reportSummary = document.getElementById("reportSummary");

const tableHead = document.getElementById("reportTableHead");
const tableBody = document.getElementById("reportTableBody");

let activeReport = null;
let isBusy = false;


// ==========================================
// AUTHENTICATION
// ==========================================

function logout() {

    sessionStorage.removeItem("sushiAdminToken");

    sessionStorage.removeItem("sushiAdmin");

    window.location.replace("login.html");

}


async function authorizedFetch(endpoint) {

    const response = await fetch(`${API_URL}${endpoint}`, {

        headers: {

            Authorization: `Bearer ${token}`

        },

        cache: "no-store"

    });

    if (
        response.status === 401 ||
        response.status === 403
    ) {

        logout();

        throw new Error("Administrator session expired.");

    }

    if (!response.ok) {

        const result = await response.json()
            .catch(() => ({}));

        throw new Error(

            result.message ||
            "Unable to complete the report request."

        );

    }

    return response;

}


async function verifyAdmin() {

    if (!token) {

        logout();

        return;

    }

    try {

        const response = await authorizedFetch("/admin/me");

        const result = await response.json();

        if (!result.success) {

            throw new Error("Unable to verify administrator.");

        }

        document.getElementById("adminUsername")
            .textContent = result.admin.username;

        pageStatus.hidden = true;

        pageContent.hidden = false;

        await generateReport();

    } catch (error) {

        pageStatus.textContent = error.message;

    }

}


// ==========================================
// DOM HELPER
// ==========================================

function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {

        element.className = className;

    }

    if (text !== undefined) {

        element.textContent = text;

    }

    return element;

}


// ==========================================
// DISPLAY MESSAGE
// ==========================================

function showMessage(message, type = "") {

    reportMessage.textContent = message;

    reportMessage.className =
        `report-message ${type}`;

}


// ==========================================
// REPORT FILTERS
// ==========================================

function getFilters() {

    const filters = {

        type: reportType.value,

        startDate: startDate.value,

        endDate: endDate.value,

        status: statusFilter.value

    };

    if (
        filters.startDate &&
        filters.endDate &&
        filters.startDate > filters.endDate
    ) {

        throw new Error(

            "Start date cannot be after end date."

        );

    }

    return filters;

}


function buildEndpoint(filters, format = "json") {

    const params = new URLSearchParams();

    params.set("format", format);

    if (filters.startDate) {

        params.set("startDate", filters.startDate);

    }

    if (filters.endDate) {

        params.set("endDate", filters.endDate);

    }

    if (filters.status !== "All") {

        params.set("status", filters.status);

    }

    return `/reports/${filters.type}?${params.toString()}`;

}


// ==========================================
// LOADING STATE
// ==========================================

function setBusy(busy) {

    isBusy = busy;

    generateButton.disabled = busy;

    resetButton.disabled = busy;

    reportType.disabled = busy;

    startDate.disabled = busy;

    endDate.disabled = busy;

    statusFilter.disabled = busy;

    downloadPDF.disabled = busy || !activeReport;

    downloadCSV.disabled = busy || !activeReport;

}


// ==========================================
// CLEAR REPORT PREVIEW
// ==========================================

function clearPreview() {

    activeReport = null;

    reportSummary.replaceChildren();

    tableHead.replaceChildren();

    tableBody.replaceChildren();

    document.getElementById("reportTitle")
        .textContent = "Report Preview";

    document.getElementById("reportPeriod")
        .textContent = "Generate a preview to continue.";

    document.getElementById("recordCount")
        .textContent = "";

    downloadPDF.disabled = true;

    downloadCSV.disabled = true;

}


// ==========================================
// GENERATE REPORT
// ==========================================

async function generateReport() {

    if (isBusy) return;

    clearPreview();

    let filters;

    try {

        filters = getFilters();

    } catch (error) {

        showMessage(error.message, "error");

        return;

    }

    setBusy(true);

    generateButton.textContent = "Generating...";

    showMessage("Fetching report data...");

    try {

        const endpoint = buildEndpoint(filters);

        const response = await authorizedFetch(endpoint);

        const result = await response.json();

        if (!result.success) {

            throw new Error(

                result.message || "Report generation failed."

            );

        }

        renderSummary(result.summary);

        renderReportTable(result.columns, result.rows);

        document.getElementById("reportTitle")
            .textContent = result.report;

        document.getElementById("reportPeriod")
            .textContent =
                `Period: ${result.period} | Status: ${result.status || "All"}`;

        document.getElementById("recordCount")
            .textContent =
                `${result.rows.length} records found.`;

        // SAVE THE FILTERS USED FOR THIS PREVIEW

        activeReport = { ...filters };

        showMessage(

            "Report generated successfully. " +
            "You can now download the PDF or CSV file.",

            "success"

        );

    } catch (error) {

        clearPreview();

        showMessage(error.message, "error");

    } finally {

        setBusy(false);

        generateButton.textContent = "Generate Preview →";

    }

}


// ==========================================
// DYNAMIC SUMMARY CARDS
// ==========================================

function renderSummary(summary) {

    reportSummary.replaceChildren();

    Object.entries(summary).forEach(([label, value]) => {

        const card = createElement(

            "article",

            "stat-card"

        );

        const heading = createElement(

            "div",

            "stat-top",

            label

        );

        const number = createElement(

            "h2",

            "",

            value

        );

        const description = createElement(

            "p",

            "",

            "Selected reporting period"

        );

        card.append(

            heading,

            number,

            description

        );

        reportSummary.appendChild(card);

    });

}


// ==========================================
// DYNAMIC REPORT TABLE
// ==========================================

function renderReportTable(columns, rows) {

    tableHead.replaceChildren();

    tableBody.replaceChildren();

    const headerRow = document.createElement("tr");

    columns.forEach(column => {

        headerRow.appendChild(

            createElement(

                "th",

                "",

                column.label

            )

        );

    });

    tableHead.appendChild(headerRow);


    // EMPTY REPORT

    if (!rows.length) {

        const row = document.createElement("tr");

        const cell = createElement(

            "td",

            "",

            "No records found for the selected filters."

        );

        cell.colSpan = columns.length;

        row.appendChild(cell);

        tableBody.appendChild(row);

        return;

    }


    // REPORT RECORDS

    rows.forEach(record => {

        const row = document.createElement("tr");

        columns.forEach(column => {

            const cell = document.createElement("td");

            const value = record[column.key] ?? "—";

            if (column.key === "status") {

                const allowedStatuses = [

                    "Pending",

                    "Confirmed",

                    "Rejected",

                    "Cancelled"

                ];

                const statusClass =
                    allowedStatuses.includes(value)

                    ? value.toLowerCase()

                    : "";

                const badge = createElement(

                    "span",

                    `status-badge ${statusClass}`,

                    value

                );

                cell.appendChild(badge);

            } else {

                cell.textContent = value;

            }

            row.appendChild(cell);

        });

        tableBody.appendChild(row);

    });

}


// ==========================================
// DOWNLOAD PDF OR CSV
// ==========================================

async function downloadReport(format) {

    if (!activeReport || isBusy) return;

    if (!["pdf", "csv"].includes(format)) return;

    setBusy(true);

    const button = format === "pdf"

        ? downloadPDF

        : downloadCSV;

    const originalText = button.textContent;

    button.textContent = "Downloading...";

    showMessage(

        `Preparing your ${format.toUpperCase()} report...`

    );

    let objectURL;

    try {

        const endpoint = buildEndpoint(

            activeReport,

            format

        );

        const response = await authorizedFetch(endpoint);

        const contentType =
            response.headers.get("Content-Type") || "";

        const expectedType = format === "pdf"

            ? "application/pdf"

            : "text/csv";

        if (!contentType.includes(expectedType)) {

            throw new Error("Unexpected report file format.");

        }

        const blob = await response.blob();

        if (!blob.size) {

            throw new Error("The generated report is empty.");

        }

        objectURL = URL.createObjectURL(blob);

        const link = document.createElement("a");

        const date = new Intl.DateTimeFormat("en-CA", {

            year: "numeric",

            month: "2-digit",

            day: "2-digit",

            timeZone: "Asia/Kolkata"

        }).format(new Date());

        link.href = objectURL;

        link.download =
            `SushiVibes-${activeReport.type}-${date}.${format}`;

        document.body.appendChild(link);

        link.click();

        link.remove();

        showMessage(

            `${format.toUpperCase()} report generated. ` +
            "Your browser has been asked to download it.",

            "success"

        );

    } catch (error) {

        showMessage(error.message, "error");

    } finally {

        if (objectURL) {

            const url = objectURL;

            setTimeout(() => {

                URL.revokeObjectURL(url);

            }, 30000);

        }

        button.textContent = originalText;

        setBusy(false);

    }

}


// ==========================================
// RESET FILTERS
// ==========================================

function resetFilters() {

    if (isBusy) return;

    reportType.value = "reservations";

    startDate.value = "";

    endDate.value = "";

    statusFilter.value = "All";

    generateReport();

}


// ==========================================
// INVALIDATE OLD PREVIEW
// ==========================================

function filtersChanged() {

    clearPreview();

    showMessage(

        "Filters changed. Generate a new report preview."

    );

}


// ==========================================
// EVENT LISTENERS
// ==========================================

reportForm.addEventListener("submit", event => {

    event.preventDefault();

    generateReport();

});


resetButton.addEventListener(

    "click",

    resetFilters

);


downloadPDF.addEventListener("click", () => {

    downloadReport("pdf");

});


downloadCSV.addEventListener("click", () => {

    downloadReport("csv");

});


[

    reportType,

    startDate,

    endDate,

    statusFilter

].forEach(element => {

    element.addEventListener("change", filtersChanged);

});


document.getElementById("logoutButton")

    .addEventListener("click", logout);


// INITIALIZE REPORT MANAGEMENT

verifyAdmin();