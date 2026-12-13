// ==================================
// RESERVATION MANAGEMENT
// ==================================

const API_URL = window.SUSHI_CONFIG.API_URL;

const token = sessionStorage.getItem("sushiAdminToken");

let allReservations = [];

let busy = false;

const pageContent = document.getElementById("pageContent");

const pageStatus = document.getElementById("pageStatus");

const tableBody = document.getElementById("reservationTableBody");

const searchInput = document.getElementById("searchInput");

const statusFilter = document.getElementById("statusFilter");

const dateFilter = document.getElementById("dateFilter");

const refreshButton = document.getElementById("refreshButton");

const messageBox = document.getElementById("reservationMessage");

const detailsModal = document.getElementById("detailsModal");


// ==================================
// LOGOUT
// ==================================

function logout() {

    sessionStorage.removeItem("sushiAdminToken");

    sessionStorage.removeItem("sushiAdmin");

    window.location.replace("login.html");

}


// ==================================
// PROTECTED API REQUEST
// ==================================

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...options,

            cache: "no-store",

            headers: {

                "Content-Type": "application/json",

                ...options.headers,

                Authorization: `Bearer ${token}`

            }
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
            result.message || "Request failed"
        );

    }

    return result;

}


// ==================================
// VERIFY ADMIN
// ==================================

async function verifyAdmin() {

    if (!token) {

        logout();

        return;

    }

    try {

        const result = await apiRequest("/admin/me");

        document.getElementById(
            "adminUsername"
        ).textContent = result.admin.username;

        pageStatus.hidden = true;

        pageContent.hidden = false;

        await loadReservations();

    } catch (error) {

        pageStatus.textContent =
            "Unable to verify session. Refresh to retry.";

    }

}


// ==================================
// DISPLAY MESSAGES
// ==================================

function showMessage(message, type) {

    messageBox.textContent = message;

    messageBox.className =
        `reservation-message ${type}`;

}


// ==================================
// FETCH RESERVATIONS
// ==================================

async function loadReservations() {

    if (busy) return;

    busy = true;

    refreshButton.disabled = true;

    refreshButton.textContent = "Loading...";

    renderFilteredReservations();

    try {

        const result = await apiRequest("/reservations");

        allReservations = result.reservations;

        updateCounts();

        return true;

    } catch (error) {

        showMessage(
            "Unable to load reservations: " + error.message,
            "error"
        );

        return false;

    } finally {

        busy = false;

        refreshButton.disabled = false;

        refreshButton.textContent = "↻ Refresh";

        renderFilteredReservations();

    }

}


// ==================================
// UPDATE KPI CARDS
// ==================================

function updateCounts() {

    document.getElementById(
        "totalCount"
    ).textContent = allReservations.length;

    document.getElementById(
        "pendingCount"
    ).textContent = allReservations.filter(
        item => item.status === "Pending"
    ).length;

    document.getElementById(
        "confirmedCount"
    ).textContent = allReservations.filter(
        item => item.status === "Confirmed"
    ).length;

}


// ==================================
// SEARCH AND FILTER
// ==================================

function renderFilteredReservations() {

    const search =
        searchInput.value.trim().toLowerCase();

    const status = statusFilter.value;

    const date = dateFilter.value;

    const filtered = allReservations.filter(item => {

        const matchesSearch = [

            item.fullName,
            item.email,
            item.phone

        ].some(value =>

            String(value || "")
                .toLowerCase()
                .includes(search)

        );

        const matchesStatus =
            !status || item.status === status;

        const matchesDate =
            !date || item.reservationDate === date;

        return (

            matchesSearch &&
            matchesStatus &&
            matchesDate

        );

    });

    document.getElementById(
        "resultCount"
    ).textContent =
        `Showing ${filtered.length} of ${allReservations.length} reservations`;

    renderReservations(filtered);

}


// ==================================
// DATE AND TIME FORMATTING
// ==================================

function formatDate(date) {

    const parsed = new Date(`${date}T00:00:00Z`);

    if (Number.isNaN(parsed.getTime())) {

        return date;

    }

    return parsed.toLocaleDateString("en-IN", {

        day: "numeric",

        month: "short",

        year: "numeric",

        timeZone: "UTC"

    });

}


function formatTime(time) {

    const [hours, minutes] =
        time.split(":").map(Number);

    const period = hours >= 12 ? "PM" : "AM";

    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;

}


// ==================================
// CREATE ACTION BUTTON
// ==================================

function createActionButton(
    label,
    className,
    handler,
    disabled = false
) {

    const button = document.createElement("button");

    button.type = "button";

    button.className =
        `action-button ${className}`;

    button.textContent = label;

    button.disabled = disabled;

    button.addEventListener("click", handler);

    return button;

}


// ==================================
// RENDER RESERVATION TABLE
// ==================================

function renderReservations(reservations) {

    tableBody.replaceChildren();

    if (!reservations.length) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 6;

        cell.className = "no-reservations";

        cell.textContent = busy
            ? "Loading reservations..."
            : "No matching reservations found.";

        row.appendChild(cell);

        tableBody.appendChild(row);

        return;

    }

    reservations.forEach(reservation => {

        const row = document.createElement("tr");


        // CUSTOMER INFORMATION

        const customerCell =
            document.createElement("td");

        const name = document.createElement("span");

        name.className = "customer-name";

        name.textContent = reservation.fullName;

        const email = document.createElement("span");

        email.className = "customer-email";

        email.textContent = reservation.email;

        customerCell.append(name, email);

        row.appendChild(customerCell);


        // GUESTS, DATE AND TIME

        const values = [

            reservation.guests,

            formatDate(reservation.reservationDate),

            formatTime(reservation.reservationTime)

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });


        // STATUS BADGE

        const statusCell = document.createElement("td");

        const badge = document.createElement("span");

        badge.className = "status-badge";

        if (
            ["Pending", "Confirmed", "Rejected", "Cancelled"]
                .includes(reservation.status)
        ) {

            badge.classList.add(
                reservation.status.toLowerCase()
            );

        }

        badge.textContent = reservation.status;

        statusCell.appendChild(badge);

        row.appendChild(statusCell);


        // ACTION BUTTONS

        const actionCell = document.createElement("td");

        const actionGroup = document.createElement("div");

        actionGroup.className = "action-group";


        // VIEW DETAILS

        actionGroup.appendChild(

            createActionButton(

                "Details",

                "details",

                () => viewDetails(reservation)

            )

        );


        // PENDING RESERVATION ACTIONS

        if (reservation.status === "Pending") {

            const bookingTime = new Date(
                `${reservation.reservationDate}T${reservation.reservationTime}:00+05:30`
            );

            const canConfirm =
                bookingTime.getTime() > Date.now();

            actionGroup.appendChild(

                createActionButton(

                    "Confirm",

                    "confirm",

                    () => updateStatus(
                        reservation._id,
                        "Confirmed"
                    ),

                    busy || !canConfirm

                )

            );

            actionGroup.appendChild(

                createActionButton(

                    "Reject",

                    "reject",

                    () => updateStatus(
                        reservation._id,
                        "Rejected"
                    ),

                    busy

                )

            );

        }


        // CONFIRMED RESERVATION ACTION

        if (reservation.status === "Confirmed") {

            actionGroup.appendChild(

                createActionButton(

                    "Cancel",

                    "cancel",

                    () => updateStatus(
                        reservation._id,
                        "Cancelled"
                    ),

                    busy

                )

            );

        }

        actionCell.appendChild(actionGroup);

        row.appendChild(actionCell);

        tableBody.appendChild(row);

    });

}


// ==================================
// VIEW CUSTOMER DETAILS
// ==================================

function viewDetails(reservation) {

    const container =
        document.getElementById("modalDetails");

    container.replaceChildren();

    const details = [

        ["Reservation ID", reservation._id],

        ["Customer Name", reservation.fullName],

        ["Email Address", reservation.email],

        ["Phone Number", reservation.phone],

        ["Number of Guests", reservation.guests],

        [
            "Booking Date",
            formatDate(reservation.reservationDate)
        ],

        [
            "Booking Time",
            formatTime(reservation.reservationTime)
        ],

        ["Status", reservation.status],
        [
    "Assigned Table",

    reservation.assignedTable
        ? reservation.assignedTable.tableNumber
        : "Not assigned"
],

[
    "Table Capacity",

    reservation.assignedTable
        ? `${reservation.assignedTable.capacity} guests`
        : "Not assigned"
],

[
    "Dining Section",

    reservation.assignedTable
        ? reservation.assignedTable.section
        : "Not assigned"
],

[
    "Dining Duration",

    `${reservation.durationMinutes || 90} minutes`
],

        [
            "Special Requests",
            reservation.specialRequests || "None"
        ],

        [
            "Created At",
            new Date(reservation.createdAt)
                .toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata"
                }) + " IST"
        ]

    ];

    details.forEach(([label, value]) => {

        const row = document.createElement("div");

        row.className = "detail-row";

        const labelElement =
            document.createElement("span");

        labelElement.className = "detail-label";

        labelElement.textContent = label;

        const valueElement =
            document.createElement("span");

        valueElement.className = "detail-value";

        valueElement.textContent = value ?? "—";

        row.append(labelElement, valueElement);

        container.appendChild(row);

    });

    detailsModal.showModal();

}


// ==================================
// UPDATE RESERVATION STATUS
// ==================================

async function updateStatus(id, status) {

    if (busy) return;

    const actionNames = {

        Confirmed: "confirm",

        Rejected: "reject",

        Cancelled: "cancel"

    };

    const confirmed = window.confirm(

        `Are you sure you want to ${actionNames[status]} this reservation?`

    );

    if (!confirmed) return;

    busy = true;

    refreshButton.disabled = true;

    renderFilteredReservations();

    try {

        const result = await apiRequest(

            `/reservations/${id}/status`,

            {

                method: "PATCH",

                body: JSON.stringify({ status })

            }

        );

        allReservations = allReservations.map(item =>

            item._id === id
                ? result.reservation
                : item

        );

        updateCounts();

        showMessage(result.message, "success");

    } catch (error) {

        showMessage(error.message, "error");

    } finally {

        busy = false;

        refreshButton.disabled = false;

        renderFilteredReservations();

    }

}


// ==================================
// EVENT LISTENERS
// ==================================

searchInput.addEventListener(
    "input",
    renderFilteredReservations
);

statusFilter.addEventListener(
    "change",
    renderFilteredReservations
);

dateFilter.addEventListener(
    "change",
    renderFilteredReservations
);


document.getElementById("clearFilters")
    .addEventListener("click", () => {

        searchInput.value = "";

        statusFilter.value = "";

        dateFilter.value = "";

        renderFilteredReservations();

    });


refreshButton.addEventListener("click", async () => {

    const loaded = await loadReservations();

    if (loaded) {

        showMessage(
            "Reservations refreshed successfully.",
            "success"
        );

    }

});


document.getElementById("closeModal")
    .addEventListener("click", () => {

        detailsModal.close();

    });


document.getElementById("closeDetailsButton")
    .addEventListener("click", () => {

        detailsModal.close();

    });


document.getElementById("logoutButton")
    .addEventListener("click", logout);


// INITIALIZE PAGE

verifyAdmin();