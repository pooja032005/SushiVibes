// ==========================================
// SUSHIVIBES CUSTOMER MANAGEMENT
// ==========================================

const API_URL = window.SUSHI_CONFIG.API_URL;

const token = sessionStorage.getItem("sushiAdminToken");

const pageStatus = document.getElementById("pageStatus");
const pageContent = document.getElementById("pageContent");

const customerSearch = document.getElementById("customerSearch");
const segmentFilter = document.getElementById("segmentFilter");
const sortFilter = document.getElementById("sortFilter");

const refreshButton = document.getElementById("refreshButton");
const customerMessage = document.getElementById("customerMessage");

const tableBody = document.getElementById("customerTableBody");

const customerDialog = document.getElementById("customerDialog");
const profileContent = document.getElementById("profileContent");

let customers = [];
let customerChart = null;
let profileRequestId = 0;


// ==========================================
// AUTHENTICATION
// ==========================================

function logout() {

    sessionStorage.removeItem("sushiAdminToken");
    sessionStorage.removeItem("sushiAdmin");

    window.location.replace("login.html");

}


async function apiRequest(endpoint) {

    const response = await fetch(`${API_URL}${endpoint}`, {

        headers: {
            Authorization: `Bearer ${token}`
        },

        cache: "no-store"

    });

    if (response.status === 401 || response.status === 403) {

        logout();

        throw new Error("Session expired.");

    }

    const result = await response.json();

    if (!response.ok || !result.success) {

        throw new Error(
            result.message || "Unable to retrieve customer data."
        );

    }

    return result;

}


async function verifyAdmin() {

    if (!token) {

        logout();

        return;

    }

    try {

        const result = await apiRequest("/admin/me");

        document.getElementById("adminUsername")
            .textContent = result.admin.username;

        pageStatus.hidden = true;
        pageContent.hidden = false;

        await loadCustomers();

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
// FORMATTERS
// ==========================================

function getInitials(name) {

    return (name || "Guest")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0).toUpperCase())
        .join("");

}


function formatBookingDate(value) {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {

        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata"

    });

}


function formatDiningDate(value) {

    if (!value) return "—";

    return new Date(`${value}T00:00:00Z`)
        .toLocaleDateString("en-IN", {

            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC"

        });

}


function formatTime(time) {

    if (!time) return "—";

    const [hours, minutes] = time.split(":").map(Number);

    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;

}


function createSegmentBadge(segment) {

    const allowed = ["New", "Returning", "Frequent"];

    const safeSegment = allowed.includes(segment)
        ? segment
        : "Unknown";

    return createElement(

        "span",

        `crm-segment ${safeSegment.toLowerCase()}`,

        safeSegment

    );

}


// ==========================================
// LOAD CUSTOMERS
// ==========================================

async function loadCustomers() {

    refreshButton.disabled = true;
    refreshButton.textContent = "Loading...";

    customerMessage.textContent = "Fetching customer records...";
    customerMessage.className = "reservation-message";

    try {

        const result = await apiRequest("/customers");

        customers = result.customers;

        updateKPIs(result.stats);

        renderSegmentation(result.stats);

        renderRelationshipOverview(result.stats);

        renderCustomers();

        customerMessage.textContent =
            "Customer records loaded successfully.";

        customerMessage.className =
            "reservation-message success";

    } catch (error) {

        customerMessage.textContent = error.message;

        customerMessage.className =
            "reservation-message error";

    } finally {

        refreshButton.disabled = false;

        refreshButton.textContent = "↻ Refresh";

    }

}


// ==========================================
// KPI CARDS
// ==========================================

function updateKPIs(stats) {

    const values = {

        totalCustomers: stats.totalCustomers,

        newCustomers: stats.newCustomers,

        returningCustomers: stats.returningCustomers,

        frequentCustomers: stats.frequentCustomers,

        returningCustomerRate:
            `${stats.returningCustomerRate}%`,

        averagePartySize: stats.averagePartySize

    };

    Object.entries(values).forEach(([id, value]) => {

        document.getElementById(id).textContent = value;

    });

}


// ==========================================
// CUSTOMER SEGMENTATION CHART
// ==========================================

function getSegments(stats) {

    return [

        {
            name: "New",
            count: stats.newCustomers,
            color: "#c5a477"
        },

        {
            name: "Returning",
            count: Math.max(
                0,
                stats.returningCustomers -
                stats.frequentCustomers
            ),
            color: "#86d3a0"
        },

        {
            name: "Frequent",
            count: stats.frequentCustomers,
            color: "#8295ad"
        }

    ];

}


function renderSegmentation(stats) {

    const canvas = document.getElementById("customerChart");

    if (typeof Chart === "undefined") {

        canvas.hidden = true;

        canvas.parentElement.textContent =
            "Chart.js unavailable. Customer statistics remain accessible.";

        return;

    }

    if (customerChart) {

        customerChart.destroy();

    }

    const segments = getSegments(stats);

    const centerText = {

        id: "customerCenterText",

        afterDraw(chart) {

            const area = chart.chartArea;

            if (!area) return;

            const ctx = chart.ctx;

            const x = (area.left + area.right) / 2;
            const y = (area.top + area.bottom) / 2;

            ctx.save();

            ctx.textAlign = "center";
            ctx.fillStyle = "#f3e9d8";
            ctx.font = "bold 30px Arial";

            ctx.fillText(stats.totalCustomers, x, y);

            ctx.fillStyle = "#aaa99e";
            ctx.font = "12px Arial";

            ctx.fillText("Customers", x, y + 20);

            ctx.restore();

        }

    };

    customerChart = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: segments.map(item => item.name),

            datasets: [{

                data: segments.map(item => item.count),

                backgroundColor: segments.map(
                    item => item.color
                ),

                borderColor: "#1b201b",

                borderWidth: 4,

                hoverOffset: 6

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "72%",

            plugins: {

                legend: {

                    position: "bottom",

                    labels: {

                        color: "#aaa99e",

                        padding: 20,

                        usePointStyle: true

                    }

                }

            }

        },

        plugins: [centerText]

    });

}


// ==========================================
// RELATIONSHIP OVERVIEW
// ==========================================

function renderRelationshipOverview(stats) {

    const container = document.getElementById(
        "relationshipOverview"
    );

    container.replaceChildren();

    getSegments(stats).forEach(segment => {

        const percentage = stats.totalCustomers

            ? segment.count / stats.totalCustomers * 100

            : 0;

        const wrapper = createElement("div");

        const label = createElement(
            "div",
            "crm-progress-label"
        );

        label.append(

            createElement(
                "span",
                "",
                `${segment.name} Customers`
            ),

            createElement(
                "span",
                "",
                `${segment.count} (${percentage.toFixed(1)}%)`
            )

        );

        const track = createElement(
            "div",
            "crm-progress-track"
        );

        const fill = createElement(
            "div",
            "crm-progress-fill"
        );

        fill.style.width = `${percentage}%`;

        fill.style.backgroundColor = segment.color;

        track.appendChild(fill);

        wrapper.append(label, track);

        container.appendChild(wrapper);

    });

    const insight = document.getElementById(
        "customerInsight"
    );

    if (!stats.totalCustomers) {

        insight.textContent =
            "No customer records are available.";

    } else if (stats.totalCustomers < 10) {

        insight.textContent =
            "The customer dataset is currently small. " +
            "Continue collecting reservation records " +
            "before evaluating customer retention.";

    } else if (stats.returningCustomerRate < 30) {

        insight.textContent =
            "Repeat reservation activity is relatively low " +
            "under the configured business rule. " +
            "Review guest feedback and customer experience.";

    } else {

        insight.textContent =
            `${stats.returningCustomerRate}% of customers ` +
            "have submitted multiple reservation requests. " +
            "Continue monitoring repeat booking activity.";

    }

}


// ==========================================
// SEARCH, FILTER AND SORT
// ==========================================

function getFilteredCustomers() {

    const search = customerSearch.value
        .trim()
        .toLowerCase();

    const segment = segmentFilter.value;

    const sort = sortFilter.value;

    const filtered = customers.filter(customer => {

        const searchableText = [

            customer.fullName,

            customer.email,

            customer.phone

        ].join(" ").toLowerCase();

        const matchesSearch =
            searchableText.includes(search);

        const matchesSegment =
            segment === "All" ||
            customer.segment === segment;

        return matchesSearch && matchesSegment;

    });

    filtered.sort((a, b) => {

        if (sort === "name") {

            return a.fullName.localeCompare(b.fullName);

        }

        if (sort === "reservations") {

            return b.totalReservations - a.totalReservations;

        }

        if (sort === "cancellations") {

            return b.cancelledReservations -
                   a.cancelledReservations;

        }

        return new Date(b.latestBooking) -
               new Date(a.latestBooking);

    });

    return filtered;

}


// ==========================================
// CUSTOMER DIRECTORY
// ==========================================

function renderCustomers() {

    const filtered = getFilteredCustomers();

    tableBody.replaceChildren();

    document.getElementById("customerCount")
        .textContent =
            `Showing ${filtered.length} of ${customers.length} customers`;

    if (!filtered.length) {

        const row = document.createElement("tr");

        const cell = createElement(
            "td",
            "",
            "No matching customers found."
        );

        cell.colSpan = 8;

        row.appendChild(cell);

        tableBody.appendChild(row);

        return;

    }

    filtered.forEach(customer => {

        const row = document.createElement("tr");


        // CUSTOMER NAME AND AVATAR

        const nameCell = document.createElement("td");

        const nameWrapper = createElement(
            "div",
            "crm-customer"
        );

        const avatar = createElement(

            "div",

            "crm-avatar",

            getInitials(customer.fullName)

        );

        const name = createElement(

            "span",

            "crm-customer-name",

            customer.fullName

        );

        nameWrapper.append(avatar, name);

        nameCell.appendChild(nameWrapper);

        row.appendChild(nameCell);


        // CONTACT INFORMATION

        const contactCell = document.createElement("td");

        const contact = createElement(
            "div",
            "crm-contact"
        );

        contact.append(

            createElement("span", "", customer.email),

            createElement("span", "", customer.phone)

        );

        contactCell.appendChild(contact);

        row.appendChild(contactCell);


        // RESERVATION COUNTS

        [

            customer.totalReservations,

            customer.confirmedReservations,

            customer.cancelledReservations

        ].forEach(value => {

            row.appendChild(
                createElement("td", "", value)
            );

        });


        // SEGMENT BADGE

        const segmentCell = document.createElement("td");

        segmentCell.appendChild(
            createSegmentBadge(customer.segment)
        );

        row.appendChild(segmentCell);


        // LAST BOOKING

        row.appendChild(

            createElement(

                "td",

                "",

                formatBookingDate(customer.latestBooking)

            )

        );


        // VIEW PROFILE BUTTON

        const actionCell = document.createElement("td");

        const button = createElement(

            "button",

            "crm-view-button",

            "View Profile"

        );

        button.addEventListener("click", () => {

            openCustomerProfile(customer.email);

        });

        actionCell.appendChild(button);

        row.appendChild(actionCell);

        tableBody.appendChild(row);

    });

}


// ==========================================
// OPEN CUSTOMER PROFILE
// ==========================================

async function openCustomerProfile(email) {

    const requestId = ++profileRequestId;

    profileContent.textContent =
        "Loading customer profile...";

    if (!customerDialog.open) {

        customerDialog.showModal();

    }

    try {

        const result = await apiRequest(

            `/customers/details?email=${encodeURIComponent(email)}`

        );

        if (
            requestId !== profileRequestId ||
            !customerDialog.open
        ) return;

        renderCustomerProfile(
            result.customer,
            result.reservations
        );

    } catch (error) {

        if (requestId !== profileRequestId) return;

        profileContent.textContent = error.message;

    }

}


// ==========================================
// RENDER CUSTOMER PROFILE
// ==========================================

function renderCustomerProfile(customer, reservations) {

    profileContent.replaceChildren();

    const header = createElement(
        "div",
        "crm-profile-header"
    );

    const avatar = createElement(

        "div",

        "crm-avatar",

        getInitials(customer.fullName)

    );

    const information = createElement("div");

    information.append(

        createElement("h3", "", customer.fullName),

        createElement("p", "", customer.email),

        createElement("p", "", customer.phone),

        createSegmentBadge(customer.segment)

    );

    header.append(avatar, information);

    profileContent.appendChild(header);


    // CUSTOMER STATISTICS

    const stats = createElement(
        "div",
        "crm-profile-stats"
    );

    const values = [

        ["Total Reservations", customer.totalReservations],

        ["Requested Guests", customer.totalGuests],

        ["Average Party Size", customer.averagePartySize],

        ["Confirmed", customer.confirmedReservations],

        ["Pending", customer.pendingReservations],

        ["Cancelled", customer.cancelledReservations],

        ["Rejected", customer.rejectedReservations],

        ["Cancellation Rate", `${customer.cancellationRate}%`],

        ["First Booking", formatBookingDate(customer.firstBooking)]

    ];

    values.forEach(([label, value]) => {

        const card = createElement(
            "div",
            "crm-profile-stat"
        );

        card.append(

            createElement("strong", "", value),

            createElement("span", "", label)

        );

        stats.appendChild(card);

    });

    profileContent.appendChild(stats);


    // RESERVATION HISTORY

    profileContent.appendChild(

        createElement(

            "h3",

            "crm-history-title",

            `Reservation History (${reservations.length})`

        )

    );

    reservations.forEach(reservation => {

        const card = createElement(
            "article",
            "crm-history-card"
        );

        const heading = createElement(
            "div",
            "crm-history-header"
        );

        const status = reservation.status;

        const allowedStatuses = [

            "Pending",

            "Confirmed",

            "Rejected",

            "Cancelled"

        ];

        const statusClass = allowedStatuses.includes(status)

            ? status.toLowerCase()

            : "";

        heading.append(

            createElement(

                "strong",

                "",

                formatDiningDate(reservation.reservationDate)

            ),

            createElement(

                "span",

                `status-badge ${statusClass}`,

                status

            )

        );

        card.appendChild(heading);

        card.appendChild(

            createElement(

                "p",

                "",

                `${formatTime(reservation.reservationTime)} · ${reservation.guests} guests`

            )

        );


        // ASSIGNED TABLE

        const table = reservation.assignedTable;

        if (table && typeof table === "object") {

            card.appendChild(

                createElement(

                    "p",

                    "",

                    `Assigned Table: ${table.tableNumber} · ${table.section} · ${table.capacity} seats`

                )

            );

        } else {

            card.appendChild(

                createElement(

                    "p",

                    "",

                    "Assigned Table: Not available"

                )

            );

        }


        // SPECIAL REQUESTS

        card.appendChild(

            createElement(

                "p",

                "",

                `Special Requests: ${reservation.specialRequests || "None"}`

            )

        );

        profileContent.appendChild(card);

    });

}


// ==========================================
// EVENT LISTENERS
// ==========================================

customerSearch.addEventListener(
    "input",
    renderCustomers
);

segmentFilter.addEventListener(
    "change",
    renderCustomers
);

sortFilter.addEventListener(
    "change",
    renderCustomers
);

refreshButton.addEventListener(
    "click",
    loadCustomers
);

document.getElementById("logoutButton")
    .addEventListener("click", logout);

document.getElementById("closeProfile")
    .addEventListener("click", () => {

        customerDialog.close();

    });

document.getElementById("closeProfileBottom")
    .addEventListener("click", () => {

        customerDialog.close();

    });

customerDialog.addEventListener("close", () => {

    profileRequestId++;

    profileContent.replaceChildren();

});


// INITIALIZE APPLICATION

verifyAdmin();