const API_URL = window.SUSHI_CONFIG.API_URL;

const token = sessionStorage.getItem("sushiAdminToken");

const $ = id => document.getElementById(id);

const bookingDate = $("bookingDate");
const bookingTime = $("bookingTime");
const floorPlan = $("floorPlanContent");
const tableModal = $("tableModal");
const refreshButton = $("refreshButton");
const checkButton = $("checkAvailability");

const statFields = [
    "totalTables",
    "totalSeats",
    "availableTables",
    "bookedTables",
    "availableSeats",
    "inactiveTables"
];

let busy = false;


// ==========================================
// AUTHENTICATION
// ==========================================

function logout() {

    sessionStorage.removeItem("sushiAdminToken");

    sessionStorage.removeItem("sushiAdmin");

    window.location.replace("login.html");

}


async function apiRequest(endpoint) {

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

        throw new Error("Session expired.");

    }

    const result = await response.json();

    if (!response.ok || !result.success) {

        throw new Error(
            result.message || "Request failed."
        );

    }

    return result;

}


// ==========================================
// INITIALIZE DATE
// ==========================================

function initializeDate() {

    const parts = new Intl.DateTimeFormat("en-GB", {

        timeZone: "Asia/Kolkata",

        year: "numeric",

        month: "2-digit",

        day: "2-digit"

    }).formatToParts(new Date());

    const p = Object.fromEntries(

        parts.map(part => [part.type, part.value])

    );

    bookingDate.value =
        `${p.year}-${p.month}-${p.day}`;

}


// ==========================================
// DISPLAY MESSAGES
// ==========================================

function showMessage(message, type = "") {

    $("tableMessage").textContent = message;

    $("tableMessage").className =
        `reservation-message ${type}`;

}


// ==========================================
// TIME FORMATTING
// ==========================================

function formatTime(time) {

    const [h, m] = time.split(":").map(Number);

    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;

}


function toMinutes(time) {

    const [h, m] = time.split(":").map(Number);

    return h * 60 + m;

}


function clockTime(minutes) {

    const hours = String(
        Math.floor(minutes / 60) % 24
    ).padStart(2, "0");

    const mins = String(
        minutes % 60
    ).padStart(2, "0");

    return `${hours}:${mins}`;

}


function departure(time, duration) {

    const end = toMinutes(time) + duration;

    return formatTime(clockTime(end)) +
        (end >= 1440 ? " (next day)" : "");

}


// ==========================================
// LOAD DYNAMIC RESTAURANT SETTINGS
// ==========================================

async function loadRestaurantSettings() {

    const [admin, publicResult] = await Promise.all([

        apiRequest("/settings"),

        apiRequest("/settings/public")

    ]);

    const settings = admin.settings;

    const publicSettings = publicResult.settings;

    const slots = publicSettings.timeSlots;


    if (!Array.isArray(slots) || !slots.length) {

        throw new Error(
            "No valid booking times are configured."
        );

    }


    if (

        settings.diningDuration !==
            publicSettings.diningDuration ||

        settings.onlineReservations !==
            publicSettings.onlineReservations

    ) {

        throw new Error(
            "Settings changed. Please refresh."
        );

    }


    const previous = bookingTime.value;

    bookingTime.replaceChildren();


    slots.forEach(time => {

        const option = document.createElement("option");

        option.value = time;

        option.textContent = formatTime(time);

        bookingTime.appendChild(option);

    });


    bookingTime.value = slots.includes(previous)

        ? previous

        : slots.includes("19:00")

            ? "19:00"

            : slots[0];


    $("currentDiningDuration").textContent =
        `${settings.diningDuration} minutes`;


    $("currentBookingInterval").textContent =
        `${settings.bookingInterval} minutes`;


    $("onlineBookingStatus").textContent =
        settings.onlineReservations
            ? "Enabled"
            : "Disabled";


    $("onlineBookingStatus").className =
        settings.onlineReservations
            ? "policy-enabled"
            : "policy-disabled";


    return {

        settings,

        slots

    };

}


// ==========================================
// FETCH DYNAMIC TABLE AVAILABILITY
// ==========================================

async function loadAvailability() {

    if (busy) return;

    busy = true;


    for (const el of [

        refreshButton,

        checkButton,

        bookingDate,

        bookingTime

    ]) {

        el.disabled = true;

    }


    checkButton.textContent = "Checking...";

    floorPlan.replaceChildren();


    statFields.forEach(id => {

        $(id).textContent = "—";

    });


    for (const id of [

        "currentDiningDuration",

        "currentBookingInterval",

        "selectedDiningPeriod",

        "onlineBookingStatus"

    ]) {

        $(id).textContent = "—";

    }


    showMessage("Loading table availability...");


    let settingsLoaded = false;


    try {

        // LOAD SETTINGS BEFORE VALIDATING TIME

        const {

            settings,

            slots

        } = await loadRestaurantSettings();


        settingsLoaded = true;


        if (!bookingDate.value || !bookingTime.value) {

            throw new Error(
                "Please select a date and time."
            );

        }


        // REQUEST TABLE AVAILABILITY

        const params = new URLSearchParams({

            date: bookingDate.value,

            time: bookingTime.value

        });


        const result = await apiRequest(

            `/tables/availability?${params}`

        );


        // VERIFY SETTINGS CONSISTENCY

        if (

            !result.isScheduledBookingTime ||

            result.durationMinutes !==
                settings.diningDuration ||

            result.onlineReservations !==
                settings.onlineReservations ||

            JSON.stringify(result.timeSlots) !==
                JSON.stringify(slots)

        ) {

            throw new Error(

                "Restaurant settings changed. " +
                "Please refresh availability."

            );

        }


        // RENDER FLOOR PLAN

        renderFloorPlan(

            result.tables,

            result.date,

            result.time,

            result.durationMinutes

        );


        // UPDATE KPI CARDS

        statFields.forEach(id => {

            $(id).textContent =
                result.stats[id] ?? "—";

        });


        // UPDATE DINING PERIOD

        const period =

            `${formatTime(result.time)} – ` +

            `${departure(
                result.time,
                result.durationMinutes
            )}`;


        $("selectedDiningPeriod").textContent =
            period;


        // SUCCESS MESSAGE

        showMessage(

            `Availability loaded for ${result.date}, ` +

            `${period} IST.` +

            (

                result.onlineReservations

                    ? ""

                    : " Online reservations are disabled."

            ),

            "success"

        );


    } catch (error) {

        floorPlan.replaceChildren();


        statFields.forEach(id => {

            $(id).textContent = "—";

        });


        showMessage(error.message, "error");


    } finally {

        busy = false;

        refreshButton.disabled = false;

        checkButton.disabled = false;

        bookingDate.disabled = false;

        bookingTime.disabled = !settingsLoaded;

        checkButton.textContent = "Check Availability";

    }

}


// ==========================================
// CREATE TABLE ILLUSTRATION
// ==========================================

function createIllustration(table) {

    const illustration =
        document.createElement("div");

    illustration.className = "table-illustration";


    const tabletop = document.createElement("div");

    tabletop.className = "table-top";

    tabletop.textContent = table.tableNumber;

    illustration.appendChild(tabletop);


    // ARRANGE CHAIRS

    for (let i = 0; i < table.capacity; i++) {

        const angle =

            2 * Math.PI * i / table.capacity

            - Math.PI / 2;


        const chair = document.createElement("div");

        chair.className = "table-chair";


        chair.style.left =

            `${50 + 40 * Math.cos(angle) - 8}px`;


        chair.style.top =

            `${50 + 40 * Math.sin(angle) - 5}px`;


        chair.style.transform =

            `rotate(${angle + Math.PI / 2}rad)`;


        illustration.appendChild(chair);

    }


    return illustration;

}


// ==========================================
// CREATE TABLE CARD
// ==========================================

function createTableCard(table, date, time, duration) {

    const card = document.createElement("button");

    card.type = "button";

    card.className =
        `floor-table ${table.status.toLowerCase()}`;


    card.setAttribute(

        "aria-label",

        `${table.tableNumber}, ${table.capacity} seats, ${table.status}`

    );


    const capacity = document.createElement("p");

    capacity.textContent = `${table.capacity} seats`;


    const status = document.createElement("span");

    status.className = "floor-table-status";

    status.textContent = table.status;


    card.append(

        createIllustration(table),

        capacity,

        status

    );


    card.addEventListener("click", () => {

        viewTableDetails(

            table,

            date,

            time,

            duration

        );

    });


    return card;

}


// ==========================================
// RENDER RESTAURANT FLOOR PLAN
// ==========================================

function renderFloorPlan(tables, date, time, duration) {

    floorPlan.replaceChildren();


    const sections = [

        [
            "Couple Dining",
            ["Couple Dining"]
        ],

        [
            "Family Dining",
            ["Family Dining"]
        ],

        [
            "Group & Premium Dining",
            ["Group Dining", "Premium Dining"]
        ],

        [
            "Other Dining",
            []
        ]

    ];


    const known = sections.flatMap(

        section => section[1]

    );


    for (const [title, names] of sections) {

        const selected = tables.filter(table =>

            names.length

                ? names.includes(table.section)

                : !known.includes(table.section)

        );


        if (!selected.length) continue;


        const container =
            document.createElement("section");

        container.className = "dining-section";


        const heading = document.createElement("h3");

        heading.textContent = title.toUpperCase();


        const grid = document.createElement("div");

        grid.className = "floor-table-grid";


        selected.forEach(table => {

            grid.appendChild(

                createTableCard(

                    table,

                    date,

                    time,

                    duration

                )

            );

        });


        container.append(heading, grid);

        floorPlan.appendChild(container);

    }

}


// ==========================================
// APPEND TABLE DETAIL
// ==========================================

function appendDetail(container, label, value) {

    const row = document.createElement("div");

    row.className = "detail-row";


    const labelElement =
        document.createElement("span");

    labelElement.className = "detail-label";

    labelElement.textContent = label;


    const valueElement =
        document.createElement("span");

    valueElement.className = "detail-value";

    valueElement.textContent = value;


    row.append(labelElement, valueElement);

    container.appendChild(row);

}


// ==========================================
// VIEW DYNAMIC TABLE DETAILS
// ==========================================

function viewTableDetails(table, date, time, duration) {

    $("tableModalTitle").textContent =
        `Table ${table.tableNumber}`;


    const container = $("tableDetails");

    container.replaceChildren();


    const details = [

        ["Table Number", table.tableNumber],

        ["Capacity", `${table.capacity} guests`],

        ["Dining Section", table.section],

        ["Status", table.status],

        ["Selected Date", date],

        [
            "Selected Arrival",
            formatTime(time) + " IST"
        ],

        [
            "Selected Departure",
            departure(time, duration) + " IST"
        ],

        [
            "Dining Duration",
            `${duration} minutes`
        ]

    ];


    details.forEach(([label, value]) => {

        appendDetail(container, label, value);

    });


    // DISPLAY OVERLAPPING RESERVATIONS

    const reservations = table.reservations || [];


    reservations.forEach((reservation, index) => {

        const heading = document.createElement("h3");

        heading.className = "table-booking-heading";

        heading.textContent =
            `Overlapping Booking ${index + 1}`;


        container.appendChild(heading);


        const d = reservation.durationMinutes ?? 60;


        const bookingDetails = [

            ["Customer", reservation.fullName],

            ["Guests", reservation.guests],

            ["Booking Date", reservation.reservationDate],

            [

                "Arrival",

                formatTime(
                    reservation.reservationTime
                ) + " IST"

            ],

            [

                "Departure",

                departure(
                    reservation.reservationTime,
                    d
                ) + " IST"

            ],

            ["Dining Duration", `${d} minutes`],

            ["Booking Status", reservation.status]

        ];


        bookingDetails.forEach(([label, value]) => {

            appendDetail(container, label, value);

        });

    });


    // NO OVERLAPPING RESERVATIONS

    if (!reservations.length) {

        appendDetail(

            container,

            "Booking Information",

            table.status === "Available"

                ? "No overlapping reservations."

                : table.status === "Inactive"

                    ? "Table is currently inactive."

                    : "Occupied. Reservation details unavailable."

        );

    }


    tableModal.showModal();

}


// ==========================================
// VERIFY ADMINISTRATOR
// ==========================================

async function verifyAdmin() {

    if (!token) return logout();


    try {

        const result = await apiRequest("/admin/me");


        $("adminUsername").textContent =
            result.admin.username;


        initializeDate();


        $("pageStatus").hidden = true;

        $("pageContent").hidden = false;


        await loadAvailability();


    } catch (error) {

        $("pageStatus").textContent =

            `Unable to initialize page: ${error.message}`;

    }

}


// ==========================================
// EVENT LISTENERS
// ==========================================

checkButton.addEventListener(

    "click",

    loadAvailability

);


refreshButton.addEventListener(

    "click",

    loadAvailability

);


bookingDate.addEventListener(

    "change",

    loadAvailability

);


bookingTime.addEventListener(

    "change",

    loadAvailability

);


$("closeModal").addEventListener("click", () => {

    tableModal.close();

});


$("closeDetails").addEventListener("click", () => {

    tableModal.close();

});


$("logoutButton").addEventListener("click", logout);


// ==========================================
// START APPLICATION
// ==========================================

verifyAdmin();