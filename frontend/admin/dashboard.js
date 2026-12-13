// ==================================
// SUSHIVIBES ADMIN DASHBOARD
// ==================================

const API_URL = `${window.SUSHI_CONFIG.API_URL}/admin`;

const token = sessionStorage.getItem("sushiAdminToken");

const dashboardContent =
    document.getElementById("dashboardContent");

const dashboardStatus =
    document.getElementById("dashboardStatus");

const refreshButton =
    document.getElementById("refreshButton");

const dataMessage =
    document.getElementById("dataMessage");

const tableBody =
    document.getElementById("reservationTableBody");


// ==================================
// LOGOUT
// ==================================

function logout() {

    sessionStorage.removeItem("sushiAdminToken");

    sessionStorage.removeItem("sushiAdmin");

    window.location.replace("login.html");

}


// ==================================
// AUTHENTICATED API REQUEST
// ==================================

async function adminRequest(endpoint) {

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            headers: {
                Authorization: `Bearer ${token}`
            },
            cache: "no-store"
        }
    );

    if (
        response.status === 401 ||
        response.status === 403
    ) {

        logout();

        throw new Error("Session expired");

    }

    const result = await response.json();

    if (!response.ok || !result.success) {

        throw new Error(
            result.message || "Unable to load data"
        );

    }

    return result;

}


// ==================================
// VERIFY ADMIN SESSION
// ==================================

async function verifyAdmin() {

    if (!token) {

        logout();

        return;

    }

    try {

        const result = await adminRequest("/me");

        document.getElementById(
            "adminUsername"
        ).textContent = result.admin.username;

        document.getElementById(
            "welcomeAdmin"
        ).textContent =
            `Welcome back, ${result.admin.username}.`;

        document.getElementById(
            "currentDate"
        ).textContent = new Date().toLocaleDateString(
            "en-IN",
            {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Asia/Kolkata"
            }
        );

        dashboardStatus.hidden = true;

        dashboardContent.hidden = false;

        await loadDashboard();

    } catch (error) {

        dashboardStatus.textContent =
            "Unable to verify your session. Refresh to retry.";

    }

}


// ==================================
// LOAD DASHBOARD DATA
// ==================================

async function loadDashboard() {

    refreshButton.disabled = true;

    refreshButton.textContent = "Loading...";

    dataMessage.textContent = "Fetching latest data...";

    try {

        const result = await adminRequest("/dashboard");

        updateStats(result.stats);

        renderStatusOverview(result.stats);

        renderReservations(result.recentReservations);

        dataMessage.textContent =
            "Last updated: " +
            new Date().toLocaleTimeString("en-IN", {
                timeZone: "Asia/Kolkata"
            }) + " IST";

    } catch (error) {

        dataMessage.textContent =
            "Unable to refresh dashboard: " + error.message;

    } finally {

        refreshButton.disabled = false;

        refreshButton.textContent = "↻ Refresh";

    }

}


// ==================================
// UPDATE KPI CARDS
// ==================================

function updateStats(stats) {

    const fields = [

        "totalReservations",
        "pendingReservations",
        "confirmedReservations",
        "rejectedReservations",
        "cancelledReservations",
        "totalGuests"

    ];

    fields.forEach(field => {

        document.getElementById(field).textContent =
            stats[field] ?? 0;

    });

}


// ==================================
// STATUS OVERVIEW
// ==================================

function renderStatusOverview(stats) {

    const container =
        document.getElementById("statusOverview");

    container.replaceChildren();

    const statuses = [

        {
            name: "Pending",
            count: stats.pendingReservations
        },

        {
            name: "Confirmed",
            count: stats.confirmedReservations
        },

        {
            name: "Rejected",
            count: stats.rejectedReservations
        },

        {
            name: "Cancelled",
            count: stats.cancelledReservations
        }

    ];

    statuses.forEach(status => {

        const percentage =
            stats.totalReservations > 0
                ? (status.count / stats.totalReservations) * 100
                : 0;

        const row = document.createElement("div");

        row.className = "status-row";

        const info = document.createElement("div");

        info.className = "status-info";

        const label = document.createElement("span");

        label.textContent = status.name;

        const value = document.createElement("span");

        value.textContent =
            `${status.count} (${percentage.toFixed(0)}%)`;

        info.append(label, value);

        const track = document.createElement("div");

        track.className = "status-track";

        const fill = document.createElement("div");

        fill.className =
            `status-fill ${status.name.toLowerCase()}`;

        fill.style.width =
            `${Math.min(100, Math.max(0, percentage))}%`;

        track.appendChild(fill);

        row.append(info, track);

        container.appendChild(row);

    });

}


// ==================================
// FORMAT DATE
// ==================================

function formatDate(date) {

    const parsedDate = new Date(`${date}T00:00:00Z`);

    if (Number.isNaN(parsedDate.getTime())) {
        return date;
    }

    return parsedDate.toLocaleDateString("en-IN", {

        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC"

    });

}


// ==================================
// FORMAT TIME
// ==================================

function formatTime(time) {

    const [hours, minutes] =
        time.split(":").map(Number);

    const period = hours >= 12 ? "PM" : "AM";

    const formattedHours = hours % 12 || 12;

    return `${formattedHours}:${String(minutes).padStart(2, "0")} ${period}`;

}


// ==================================
// RENDER RESERVATIONS
// ==================================

function renderReservations(reservations) {

    tableBody.replaceChildren();

    if (!reservations.length) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 5;

        cell.textContent = "No reservations found.";

        row.appendChild(cell);

        tableBody.appendChild(row);

        return;

    }

    reservations.forEach(reservation => {

        const row = document.createElement("tr");

        const values = [

            reservation.fullName,

            reservation.guests,

            formatDate(reservation.reservationDate),

            formatTime(reservation.reservationTime)

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        const statusCell = document.createElement("td");

        const badge = document.createElement("span");

        badge.className = "status-badge";

        const allowedStatuses = [

            "Pending",
            "Confirmed",
            "Rejected",
            "Cancelled"

        ];

        if (allowedStatuses.includes(reservation.status)) {

            badge.classList.add(
                reservation.status.toLowerCase()
            );

        }

        badge.textContent = reservation.status;

        statusCell.appendChild(badge);

        row.appendChild(statusCell);

        tableBody.appendChild(row);

    });

}


// ==================================
// EVENT LISTENERS
// ==================================

document.getElementById("logoutButton")
    .addEventListener("click", logout);

refreshButton.addEventListener(
    "click",
    loadDashboard
);


// INITIALIZE DASHBOARD

verifyAdmin();