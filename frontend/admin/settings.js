// ==========================================
// SUSHIVIBES SETTINGS MANAGEMENT
// ==========================================

const API_URL = window.SUSHI_CONFIG.API_URL;

const token = sessionStorage.getItem("sushiAdminToken");

const pageStatus = document.getElementById("pageStatus");

const pageContent = document.getElementById("pageContent");

const settingsForm = document.getElementById("settingsForm");

const saveButton = document.getElementById("saveButton");

const discardButton = document.getElementById("discardButton");

const settingsMessage = document.getElementById("settingsMessage");

const slotPreview = document.getElementById("slotPreview");

const slotCount = document.getElementById("slotCount");

const reservationToggle =
    document.getElementById("onlineReservations");

const reservationState =
    document.getElementById("reservationState");


const stringFields = [

    "restaurantName",
    "contactEmail",
    "contactPhone",
    "address",
    "lunchOpening",
    "lunchClosing",
    "dinnerOpening",
    "dinnerClosing"

];

const numberFields = [

    "maximumGuests",
    "diningDuration",
    "bookingInterval",
    "advanceBookingDays"

];

let savedSettings = null;

let isBusy = false;


// ==========================================
// LOGOUT
// ==========================================

function logout() {

    sessionStorage.removeItem("sushiAdminToken");

    sessionStorage.removeItem("sushiAdmin");

    window.location.replace("login.html");

}


// ==========================================
// AUTHORIZED API REQUEST
// ==========================================

async function adminRequest(endpoint, options = {}) {

    const response = await fetch(

        `${API_URL}${endpoint}`,

        {

            ...options,

            headers: {

                "Content-Type": "application/json",

                Authorization: `Bearer ${token}`,

                ...options.headers

            },

            cache: "no-store"

        }

    );

    if (
        response.status === 401 ||
        response.status === 403
    ) {

        logout();

        throw new Error("Administrator session expired.");

    }

    const result = await response.json()
        .catch(() => ({}));

    if (!response.ok || !result.success) {

        throw new Error(

            result.message ||
            "Unable to complete the request."

        );

    }

    return result;

}


// ==========================================
// VERIFY ADMINISTRATOR
// ==========================================

async function verifyAdmin() {

    if (!token) {

        logout();

        return;

    }

    try {

        const result = await adminRequest("/admin/me");

        document.getElementById("adminUsername")
            .textContent = result.admin.username;

        document.getElementById("accountUsername")
            .textContent = result.admin.username;

        document.getElementById("accountEmail")
            .textContent = result.admin.email;

        const changedAt = result.admin.passwordChangedAt;
        document.getElementById("passwordLastChanged").textContent = changedAt
            ? "Last password change: " + new Date(changedAt).toLocaleString("en-IN", {timeZone: "Asia/Kolkata"}) + " IST"
            : "No password change recorded yet.";

        await loadSettings();

        pageStatus.hidden = true;

        pageContent.hidden = false;

    } catch (error) {

        pageStatus.textContent =

            "Unable to load settings: " + error.message;

    }

}


// ==========================================
// DISPLAY MESSAGES
// ==========================================

function showMessage(message, type = "") {

    settingsMessage.textContent = message;

    settingsMessage.className =

        `report-message ${type}`;

}


// ==========================================
// LOADING STATE
// ==========================================

function setBusy(busy) {

    isBusy = busy;

    settingsForm.querySelectorAll(

        "input, select, textarea, button"

    ).forEach(element => {

        element.disabled = busy;

    });

    saveButton.textContent = busy

        ? "Saving Settings..."

        : "Save Restaurant Settings";

}


// ==========================================
// LOAD SETTINGS FROM MONGODB
// ==========================================

async function loadSettings() {

    const result = await adminRequest("/settings");

    savedSettings = { ...result.settings };

    populateForm(savedSettings);

}


// ==========================================
// POPULATE SETTINGS FORM
// ==========================================

function populateForm(settings) {

    [...stringFields, ...numberFields]

        .forEach(field => {

            document.getElementById(field).value =

                settings[field] ?? "";

        });

    reservationToggle.checked =

        settings.onlineReservations === true;

    updateReservationState();

    renderTimeSlots();

    updateTimestamp(settings.updatedAt);

}


// ==========================================
// LAST UPDATED TIMESTAMP
// ==========================================

function updateTimestamp(timestamp) {

    const element =
        document.getElementById("lastUpdated");

    if (!timestamp) {

        element.textContent =

            "No update timestamp available.";

        return;

    }

    element.textContent =

        "Last saved: " +

        new Date(timestamp).toLocaleString("en-IN", {

            timeZone: "Asia/Kolkata"

        }) +

        " IST";

}


// ==========================================
// READ FORM VALUES
// ==========================================

function getFormValues() {

    const values = {};

    stringFields.forEach(field => {

        values[field] =

            document.getElementById(field)
                .value.trim();

    });

    numberFields.forEach(field => {

        const rawValue =
            document.getElementById(field).value;

        values[field] = rawValue === ""

            ? NaN

            : Number(rawValue);

    });

    values.onlineReservations =

        reservationToggle.checked;

    return values;

}


// ==========================================
// TIME HELPERS
// ==========================================

function toMinutes(time) {

    if (
        typeof time !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    ) {

        throw new Error("Enter valid operating hours.");

    }

    const [hours, minutes] =

        time.split(":").map(Number);

    return hours * 60 + minutes;

}


function formatTime(minutes) {

    const hours = Math.floor(minutes / 60);

    const mins = String(minutes % 60)
        .padStart(2, "0");

    const period = hours >= 12 ? "PM" : "AM";

    return `${hours % 12 || 12}:${mins} ${period}`;

}


// ==========================================
// VALIDATE OPERATING HOURS
// ==========================================

function validateSchedule(values) {

    const lunchStart = toMinutes(values.lunchOpening);

    const lunchEnd = toMinutes(values.lunchClosing);

    const dinnerStart = toMinutes(values.dinnerOpening);

    const dinnerEnd = toMinutes(values.dinnerClosing);

    if (

        lunchStart >= lunchEnd ||

        dinnerStart >= dinnerEnd ||

        lunchEnd > dinnerStart

    ) {

        throw new Error(

            "Operating hours are invalid or overlapping."

        );

    }

    if (
        ![30, 60, 90, 120].includes(values.diningDuration)
    ) {

        throw new Error("Invalid dining duration.");

    }

    if (
        ![15, 30, 60].includes(values.bookingInterval)
    ) {

        throw new Error("Invalid booking interval.");

    }

    if (

        values.diningDuration > lunchEnd - lunchStart ||

        values.diningDuration > dinnerEnd - dinnerStart

    ) {

        throw new Error(

            "Dining duration exceeds operating hours."

        );

    }

}


// ==========================================
// VALIDATE ALL SETTINGS
// ==========================================

function validateSettings(values) {

    if (!values.restaurantName) {

        throw new Error("Restaurant name is required.");

    }

    if (
        !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/
            .test(values.contactEmail)
    ) {

        throw new Error("Enter a valid contact email.");

    }

    if (!/^\d{10}$/.test(values.contactPhone)) {

        throw new Error(

            "Contact phone must contain exactly 10 digits."

        );

    }

    if (!values.address) {

        throw new Error("Restaurant address is required.");

    }

    if (

        !Number.isInteger(values.maximumGuests) ||

        values.maximumGuests < 1 ||

        values.maximumGuests > 8

    ) {

        throw new Error(

            "Maximum guests must be between 1 and 8."

        );

    }

    if (

        !Number.isInteger(values.advanceBookingDays) ||

        values.advanceBookingDays < 1 ||

        values.advanceBookingDays > 365

    ) {

        throw new Error(

            "Advance booking days must be between 1 and 365."

        );

    }

    validateSchedule(values);

}


// ==========================================
// GENERATE BOOKING TIME SLOT PREVIEW
// ==========================================

function renderTimeSlots() {

    slotPreview.replaceChildren();

    slotCount.textContent = "";

    try {

        const values = getFormValues();

        validateSchedule(values);

        const periods = [

            [
                values.lunchOpening,
                values.lunchClosing
            ],

            [
                values.dinnerOpening,
                values.dinnerClosing
            ]

        ];

        let count = 0;

        periods.forEach(([opening, closing]) => {

            const start = toMinutes(opening);

            const end = toMinutes(closing);

            for (

                let time = start;

                time + values.diningDuration <= end;

                time += values.bookingInterval

            ) {

                const slot = document.createElement("span");

                slot.className = "settings-slot";

                slot.textContent = formatTime(time);

                slotPreview.appendChild(slot);

                count++;

            }

        });

        slotCount.textContent =

            `${count} generated booking slots per day.`;

        if (!values.onlineReservations) {

            slotCount.textContent +=

                " Online reservations are disabled in this configuration.";

        }

    } catch (error) {

        const message = document.createElement("p");

        message.className = "settings-slot-error";

        message.textContent = error.message;

        slotPreview.appendChild(message);

    }

}


// ==========================================
// ONLINE RESERVATION STATE
// ==========================================

function updateReservationState() {

    const enabled = reservationToggle.checked;

    reservationState.textContent = enabled

        ? "Online reservations: Enabled"

        : "Online reservations: Disabled";

    reservationState.className = enabled

        ? "settings-state enabled"

        : "settings-state disabled";

}


// ==========================================
// SAVE SETTINGS
// ==========================================

async function saveSettings(event) {

    event.preventDefault();

    if (isBusy || passwordBusy) return;

    let values;

    try {

        values = getFormValues();

        validateSettings(values);

    } catch (error) {

        showMessage(error.message, "error");

        return;

    }

    setBusy(true);

    showMessage("Saving restaurant configuration...");

    try {

        const result = await adminRequest(

            "/settings",

            {

                method: "PUT",

                body: JSON.stringify(values)

            }

        );

        savedSettings = { ...result.settings };

        populateForm(savedSettings);

        showMessage(

            result.message ||

            "Restaurant settings saved successfully!",

            "success"

        );

    } catch (error) {

        showMessage(error.message, "error");

    } finally {

        setBusy(false);

    }

}


// ==========================================
// DISCARD UNSAVED CHANGES
// ==========================================

function discardChanges() {

    if (isBusy || !savedSettings) return;

    populateForm(savedSettings);

    showMessage(

        "Unsaved changes discarded. Saved settings restored.",

        "success"

    );

}


// ==========================================
// DETECT UNSAVED CHANGES
// ==========================================

function handleFormChange() {

    if (!savedSettings) return;

    updateReservationState();

    renderTimeSlots();

    const current = getFormValues();

    const changed = Object.keys(current).some(

        field => current[field] !== savedSettings[field]

    );

    showMessage(

        changed ? "You have unsaved changes." : ""

    );

}


// ==========================================
// EVENT LISTENERS
// ==========================================

settingsForm.addEventListener(

    "submit",

    saveSettings

);

settingsForm.addEventListener(

    "input",

    handleFormChange

);

settingsForm.addEventListener(

    "change",

    handleFormChange

);

discardButton.addEventListener(

    "click",

    discardChanges

);

document.getElementById("contactPhone")

    .addEventListener("input", event => {

        event.target.value = event.target.value

            .replace(/\D/g, "")

            .slice(0, 10);

    });

document.getElementById("logoutButton")

    .addEventListener("click", logout);


// INITIALIZE SETTINGS PAGE


// ACCOUNT SECURITY — separate from restaurant configuration
const passwordForm = document.getElementById("passwordForm");
const currentPassword = document.getElementById("currentPassword");
const newPassword = document.getElementById("newPassword");
const confirmPassword = document.getElementById("confirmPassword");
const passwordSaveButton = document.getElementById("passwordSaveButton");
const passwordMessage = document.getElementById("passwordMessage");
let passwordBusy = false;

function passwordChecks(value) {
    return [value.length >= 12, /[A-Z]/.test(value), /[a-z]/.test(value), /[0-9]/.test(value), /[^A-Za-z0-9\s]/.test(value)];
}
function passwordBytes(value) {
    return new TextEncoder().encode(value).length;
}
function updatePasswordStrength() {
    const checks = passwordChecks(newPassword.value);
    const score = checks.filter(Boolean).length;
    document.getElementById("passwordMeter").value = score;
    document.getElementById("passwordStrength").textContent = `Password requirements: ${score} of 5 met` + (passwordBytes(newPassword.value) > 72 ? " — exceeds 72 bytes" : "");
    document.querySelectorAll("#passwordRules li").forEach((li, i) => li.classList.toggle("met", checks[i]));
}
function showPasswordMessage(message, type = "") {
    passwordMessage.textContent = message;
    passwordMessage.className = `report-message ${type}`;
}
newPassword.addEventListener("input", updatePasswordStrength);
passwordForm.querySelectorAll("[data-password]").forEach(button => {
    button.addEventListener("click", () => {
        const field = document.getElementById(button.dataset.password);
        const show = field.type === "password";
        field.type = show ? "text" : "password";
        button.textContent = show ? "Hide" : "Show";
        button.setAttribute("aria-pressed", String(show));
        button.setAttribute("aria-label", `${show ? "Hide" : "Show"} ${field.labels[0].textContent.toLowerCase()}`);
    });
});
passwordForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (passwordBusy || isBusy) return;
    if (savedSettings && Object.entries(getFormValues()).some(([key, value]) => value !== savedSettings[key])) {
        showPasswordMessage("Save or discard unsaved restaurant settings first.", "error");
        return;
    }
    const values = {currentPassword: currentPassword.value, newPassword: newPassword.value, confirmPassword: confirmPassword.value};
    if (Object.values(values).some(value => !value || passwordBytes(value) > 72)) {
        showPasswordMessage("All password fields are required and must not exceed 72 UTF-8 bytes.", "error"); return;
    }
    if (!passwordChecks(values.newPassword).every(Boolean)) {
        showPasswordMessage("Meet all five password requirements.", "error"); return;
    }
    if (values.newPassword !== values.confirmPassword) {
        showPasswordMessage("New passwords do not match.", "error"); return;
    }
    if (values.newPassword === values.currentPassword) {
        showPasswordMessage("Choose a different password.", "error"); return;
    }
    passwordBusy = true;
    passwordForm.querySelectorAll("input, button").forEach(el => el.disabled = true);
    passwordSaveButton.textContent = "Updating Password...";
    showPasswordMessage("Updating password...");
    let changed = false;
    try {
        const result = await adminRequest("/admin/change-password", {method: "PUT", body: JSON.stringify(values)});
        changed = true;
        passwordForm.reset();
        updatePasswordStrength();
        sessionStorage.removeItem("sushiAdminToken");
        sessionStorage.removeItem("sushiAdmin");
        showPasswordMessage(result.message || "Password updated. Please log in again.", "success");
        setTimeout(logout, 1500);
    } catch (error) {
        showPasswordMessage(error.message, "error");
    } finally {
        if (!changed) {
            passwordBusy = false;
            passwordForm.querySelectorAll("input, button").forEach(el => el.disabled = false);
            passwordSaveButton.textContent = "Update Password";
        }
    }
});
updatePasswordStrength();

verifyAdmin();