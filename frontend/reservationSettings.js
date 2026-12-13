// ==========================================
// DYNAMIC RESTAURANT SETTINGS
// ==========================================

const SETTINGS_API_URL =
    `${window.SUSHI_CONFIG.API_URL}/settings/public`;

let restaurantSettings = null;

const bookingForm =
    document.getElementById("reservationForm");

const bookingGuests =
    document.getElementById("guests");

const bookingDate =
    document.getElementById("reservationDate");

const bookingTime =
    document.getElementById("reservationTime");

const bookingSubmit =
    document.getElementById("reservationSubmit");

const bookingNotice =
    document.getElementById("bookingNotice");


// ==========================================
// INDIAN STANDARD TIME
// ==========================================

function getISTDate(date = new Date()) {

    const parts = new Intl.DateTimeFormat("en-GB", {

        timeZone: "Asia/Kolkata",

        year: "numeric",

        month: "2-digit",

        day: "2-digit"

    }).formatToParts(date);

    const get = type =>
        parts.find(part => part.type === type).value;

    return `${get("year")}-${get("month")}-${get("day")}`;

}


function addBookingDays(dateString, days) {

    const date = new Date(
        `${dateString}T00:00:00Z`
    );

    date.setUTCDate(date.getUTCDate() + days);

    return date.toISOString().slice(0, 10);

}


// ==========================================
// FORMAT BOOKING TIME
// ==========================================

function formatBookingTime(time) {

    const [hours, minutes] =
        time.split(":").map(Number);

    const period = hours >= 12 ? "PM" : "AM";

    return `${hours % 12 || 12}:` +
        `${String(minutes).padStart(2, "0")} ${period}`;

}


// ==========================================
// DISPLAY BOOKING NOTICE
// ==========================================

function showBookingNotice(message, type = "info") {

    bookingNotice.textContent = message;

    bookingNotice.className =
        `booking-notice ${type}`;

}


// ==========================================
// ENABLE OR DISABLE BOOKING FORM
// ==========================================

function setBookingEnabled(enabled) {

    bookingForm.querySelectorAll(

        "input, select, textarea, button"

    ).forEach(element => {

        element.disabled = !enabled;

    });

}


// ==========================================
// UPDATE GUEST OPTIONS
// ==========================================

function updateGuestOptions() {

    const previousValue = bookingGuests.value;

    bookingGuests.replaceChildren();

    const placeholder = new Option(
        "Select Guests", ""
    );

    placeholder.disabled = true;

    placeholder.selected = true;

    bookingGuests.appendChild(placeholder);

    for (

        let count = 1;

        count <= restaurantSettings.maximumGuests;

        count++

    ) {

        const label = count === 1

            ? "1 Guest"

            : `${count} Guests`;

        bookingGuests.appendChild(

            new Option(label, String(count))

        );

    }

    if (
        Number(previousValue) >= 1 &&
        Number(previousValue) <=
            restaurantSettings.maximumGuests
    ) {

        bookingGuests.value = previousValue;

    }

}


// ==========================================
// UPDATE DATE LIMITS
// ==========================================

function updateBookingDates() {

    const today = getISTDate();

    bookingDate.min = today;

    bookingDate.max = addBookingDays(

        today,

        restaurantSettings.advanceBookingDays

    );

    if (

        bookingDate.value &&

        (
            bookingDate.value < bookingDate.min ||

            bookingDate.value > bookingDate.max
        )

    ) {

        bookingDate.value = "";

    }

}


// ==========================================
// UPDATE AVAILABLE BOOKING TIME SLOTS
// ==========================================

function updateBookingTimeSlots() {

    if (!restaurantSettings) return;

    const previousTime = bookingTime.value;

    bookingTime.replaceChildren();

    const placeholder = new Option(
        "Select Time", ""
    );

    placeholder.disabled = true;

    placeholder.selected = true;

    bookingTime.appendChild(placeholder);

    const selectedDate = bookingDate.value;

    let availableCount = 0;

    restaurantSettings.timeSlots.forEach(time => {

        if (selectedDate) {

            const reservationDateTime = new Date(

                `${selectedDate}T${time}:00+05:30`

            );

            if (reservationDateTime <= new Date()) {

                return;

            }

        }

        bookingTime.appendChild(

            new Option(
                formatBookingTime(time),
                time
            )

        );

        availableCount++;

    });

    const previousOptionExists =

        Array.from(bookingTime.options)

            .some(option =>
                option.value === previousTime
            );

    if (previousTime && previousOptionExists) {

        bookingTime.value = previousTime;

    }

    bookingTime.disabled =

        !restaurantSettings.onlineReservations ||

        availableCount === 0;

    if (availableCount === 0) {

        showBookingNotice(

            "No remaining booking slots for this date. " +
            "Please select another date.",

            "warning"

        );

    } else if (restaurantSettings.onlineReservations) {

        showBookingNotice(

            `Reservations for up to ` +
            `${restaurantSettings.maximumGuests} guests. ` +
            `Book up to ` +
            `${restaurantSettings.advanceBookingDays} days ` +
            `in advance. ` +
            `Dining duration: ` +
            `${restaurantSettings.diningDuration} minutes.`

        );

    }

}


// ==========================================
// LOAD RESTAURANT SETTINGS
// ==========================================

async function loadRestaurantSettings() {

    setBookingEnabled(false);

    showBookingNotice(
        "Loading restaurant booking preferences..."
    );

    try {

        const response = await fetch(

            SETTINGS_API_URL,

            { cache: "no-store" }

        );

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                "Unable to load restaurant settings."
            );

        }

        restaurantSettings = result.settings;

        updateGuestOptions();

        updateBookingDates();

        if (!restaurantSettings.onlineReservations) {

            setBookingEnabled(false);

            showBookingNotice(

                "Online reservations are temporarily closed. " +
                "Please contact the restaurant directly.",

                "warning"

            );

            return;

        }

        setBookingEnabled(true);

        updateBookingTimeSlots();

    } catch (error) {

        restaurantSettings = null;

        setBookingEnabled(false);

        showBookingNotice(

            "The reservation service is currently unavailable. " +
            "Please refresh the page and try again.",

            "error"

        );

        console.error(
            "Restaurant settings error:",
            error.message
        );

    }

}


// ==========================================
// DYNAMIC RESERVATION VALIDATION
// ==========================================

function validateRestaurantBooking() {

    if (!restaurantSettings) {

        return "Restaurant settings are unavailable.";

    }

    if (!restaurantSettings.onlineReservations) {

        return "Online reservations are currently closed.";

    }

    const guests = Number(bookingGuests.value);

    if (

        !Number.isInteger(guests) ||

        guests < 1 ||

        guests > restaurantSettings.maximumGuests

    ) {

        return `Maximum allowed guests: ` +
            `${restaurantSettings.maximumGuests}.`;

    }

    const today = getISTDate();

    const maximumDate = addBookingDays(

        today,

        restaurantSettings.advanceBookingDays

    );

    if (

        !bookingDate.value ||

        bookingDate.value < today ||

        bookingDate.value > maximumDate

    ) {

        return "Select a date within the allowed booking period.";

    }

    if (

        !restaurantSettings.timeSlots.includes(
            bookingTime.value
        )

    ) {

        return "Select a valid reservation time.";

    }

    const selectedDateTime = new Date(

        `${bookingDate.value}T${bookingTime.value}:00+05:30`

    );

    if (selectedDateTime <= new Date()) {

        return "Please select a future reservation time.";

    }

    return null;

}


// ==========================================
// EVENT LISTENERS
// ==========================================

bookingDate.addEventListener(

    "change",

    updateBookingTimeSlots

);

bookingForm.addEventListener("reset", () => {

    setTimeout(() => {

        if (restaurantSettings) {

            updateBookingDates();

            updateBookingTimeSlots();

        }

    }, 0);

});


// INITIALIZE DYNAMIC SETTINGS

loadRestaurantSettings();