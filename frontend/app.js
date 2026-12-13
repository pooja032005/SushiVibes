
let currentTheme = 0;

const hero = document.querySelector(".hero");
const foodStage = document.getElementById("food-stage");

const title = document.getElementById("theme-title");
const dishName = document.getElementById("dish-name");
const description = document.getElementById("dish-description");

const slideNumber = document.getElementById("slide-number");
const slideCount = document.getElementById("slide-count");

const leftImage = document.getElementById("food-left");
const centerImage = document.getElementById("food-center");
const rightImage = document.getElementById("food-right");

const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");

let animationTimer;
let autoPlayTimer;

function loadTheme(index) {

    currentTheme =
        ((index % themes.length) + themes.length) % themes.length;

    const theme = themes[currentTheme];

    document.documentElement.style.setProperty(
        "--bg-start", theme.start
    );

    document.documentElement.style.setProperty(
        "--bg-end", theme.end
    );

    document.documentElement.style.setProperty(
        "--title-color", theme.textColor
    );

    title.textContent = theme.title;
    dishName.textContent = theme.name;
    description.textContent = theme.description;

    const number = String(currentTheme + 1)
        .padStart(2, "0");

    const total = String(themes.length)
        .padStart(2, "0");

    slideNumber.textContent =
        `${number} / ${total} — SIGNATURE COLLECTION`;

    slideCount.textContent =
        `${number} / ${total}`;

    leftImage.src =
        `assets/images/${theme.image}-left.png`;

    centerImage.src =
        `assets/images/${theme.image}.png`;

    rightImage.src =
        `assets/images/${theme.image}-right.png`;

    // Update theme-specific ingredients
    updateIngredients(currentTheme);

    hero.classList.remove("is-changing");

    void hero.offsetWidth;

    hero.classList.add("is-changing");

    clearTimeout(animationTimer);

    animationTimer = setTimeout(() => {
        hero.classList.remove("is-changing");
    }, 1200);
}

function restartAutoPlay() {

    clearInterval(autoPlayTimer);

    autoPlayTimer = setInterval(() => {
        loadTheme(currentTheme + 1);
    }, 7000);
}

// Next button
nextBtn.addEventListener("click", () => {
    loadTheme(currentTheme + 1);
    restartAutoPlay();
});

// Previous button
prevBtn.addEventListener("click", () => {
    loadTheme(currentTheme - 1);
    restartAutoPlay();
});

// Keyboard navigation
document.addEventListener("keydown", (event) => {

    if (event.key === "ArrowRight") {
        loadTheme(currentTheme + 1);
        restartAutoPlay();
    }

    if (event.key === "ArrowLeft") {
        loadTheme(currentTheme - 1);
        restartAutoPlay();
    }
});

// Mouse parallax
hero.addEventListener("mousemove", (event) => {

    if (window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches) return;

    const rect = hero.getBoundingClientRect();

    const x =
        (event.clientX - rect.left - rect.width / 2)
        / 35;

    const y =
        (event.clientY - rect.top - rect.height / 2)
        / 35;

    foodStage.style.transform =
        `translate(${x}px, ${y}px)`;
});

hero.addEventListener("mouseleave", () => {
    foodStage.style.transform = "translate(0, 0)";
});

// Hide unavailable images until assets are added
document.querySelectorAll(".plate img, .ingredient")
    .forEach(img => {

        img.addEventListener("error", () => {
            img.style.visibility = "hidden";
        });

        img.addEventListener("load", () => {
            img.style.visibility = "visible";
        });

        if (img.complete && img.naturalWidth === 0) {
            img.style.visibility = "hidden";
        }
    });

// Theme-specific floating ingredients

const themeIngredients = [
    // SALMON
    ["salmon-slice.png", "lime.png", "sesame.png"],

    // EMERALD
    ["avocado.png", "leaf.png", "lime.png"],

    // GOLDEN
    ["sesame.png", "lime.png", "avocado.png"],

    // MIDNIGHT
    ["leaf.png", "salmon-slice.png", "sesame.png"],

    // CRIMSON
    ["chilli.png", "salmon-slice.png", "sesame.png"],

    // TOKYO
    ["avocado.png", "chilli.png", "leaf.png"]
];

function updateIngredients(index) {

    const ingredients = document.querySelectorAll(".ingredient");

    const selectedIngredients = themeIngredients[index];

    if (!selectedIngredients) return;

    ingredients.forEach((img, i) => {

        if (selectedIngredients[i]) {

            img.src = "assets/ingredients/" +
                      selectedIngredients[i];

        }

    });
}


// Initialize
loadTheme(5);

if (!window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches) {
    restartAutoPlay();
}


// ==============================
// INTERACTIVE RESTAURANT MENU
// ==============================

const menuGrid = document.getElementById("menuGrid");

const filterButtons =
    document.querySelectorAll(".filter-btn");

function renderMenu(category = "All") {

    const filteredItems =
        category === "All"
            ? menuItems
            : menuItems.filter(
                item => item.category === category
            );

    menuGrid.innerHTML = filteredItems.map((item, index) => `

        <article class="menu-card"
                 style="animation-delay: ${index * 0.08}s">

            <div class="menu-card-image"
                 style="background: ${item.color}">

                <span class="menu-tag">
                    ${item.tag}
                </span>

                <img
                    src="assets/images/${item.image}"
                    alt="${item.name}"
                    loading="lazy"
                >

            </div>

            <div class="menu-card-content">

                <span class="menu-category">
                    ${item.category}
                </span>

                <h3>${item.name}</h3>

                <p>${item.description}</p>

                <div class="menu-card-footer">

                    <span class="menu-price">
                        ₹${item.price.toLocaleString("en-IN")}
                    </span>

                    <span class="menu-card-label">
                        FRESHLY CRAFTED
                    </span>

                </div>

            </div>

        </article>

    `).join("");

}

// Category filtering

filterButtons.forEach(button => {

    button.addEventListener("click", () => {

        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        renderMenu(button.dataset.category);

    });

});

// Display all dishes initially

renderMenu();

// ==============================
// SCROLL REVEAL ANIMATIONS
// ==============================

const revealElements =
    document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {

    const revealObserver = new IntersectionObserver(
        (entries, observer) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    observer.unobserve(entry.target);

                }

            });

        },
        {
            threshold: 0.15
        }
    );

    revealElements.forEach(element => {

        element.classList.add("reveal-pending");

        revealObserver.observe(element);

    });

}


// ==================================
// TABLE RESERVATION VALIDATION
// ==================================

const reservationForm =
    document.getElementById("reservationForm");

const fullName =
    document.getElementById("fullName");

const email =
    document.getElementById("email");

const phone =
    document.getElementById("phone");

const reservationDate =
    document.getElementById("reservationDate");

const reservationTime =
    document.getElementById("reservationTime");

const specialRequests =
    document.getElementById("specialRequests");

const requestCounter =
    document.getElementById("requestCounter");

const reservationMessage =
    document.getElementById("reservationMessage");

const reservationSubmit =
    document.getElementById("reservationSubmit");


// ==================================
// FULL NAME VALIDATION
// ==================================

fullName.addEventListener("input", function () {

    this.value = this.value
        .replace(/[^A-Za-z ]/g, "")
        .slice(0, 15);

    this.setCustomValidity("");

});


// ==================================
// PHONE NUMBER VALIDATION
// ==================================

phone.addEventListener("input", function () {

    this.value = this.value
        .replace(/[^0-9]/g, "")
        .slice(0, 10);

    this.setCustomValidity("");

});


// ==================================
// EMAIL VALIDATION
// ==================================

email.addEventListener("input", function () {

    this.setCustomValidity("");

});

email.addEventListener("blur", function () {

    const emailPattern =
        /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

    if (this.value !== "" &&
        !emailPattern.test(this.value)) {

        this.setCustomValidity(
            "Please enter a valid email address."
        );

    } else {

        this.setCustomValidity("");

    }

});


// ==================================
// SPECIAL REQUEST CHARACTER LIMIT
// ==================================

specialRequests.addEventListener("input", function () {

    this.value = this.value.slice(0, 200);

    const count = this.value.length;

    requestCounter.textContent =
        `${count} / 200 characters`;

    requestCounter.classList.toggle(
        "limit-reached",
        count === 200
    );

});


// ==================================
// RESERVATION DATE VALIDATION
// ==================================

function getToday() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1)
        .padStart(2, "0");

    const day = String(today.getDate())
        .padStart(2, "0");

    return `${year}-${month}-${day}`;

}

reservationDate.min = getToday();


// ==================================
// ENABLE RESERVATION BUTTON
// ==================================

reservationSubmit.disabled = false;

reservationMessage.textContent =
    "Experience Japanese dining at its finest.";


// ==================================
// DISPLAY ERROR MESSAGE
// ==================================

function showReservationError(message) {

    reservationMessage.textContent = message;

    reservationMessage.className =
        "reservation-message error";

}

// ==================================
// RESERVATION BACKEND INTEGRATION
// ==================================

reservationForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const policyError = validateRestaurantBooking();

    if (policyError) {

        const message =
            document.getElementById("reservationMessage");

        message.textContent = policyError;

        message.style.color = "#ff9999";

        return;

    }
    const nameValue = fullName.value.trim();

    const emailValue = email.value.trim();

    const phoneValue = phone.value.trim();

    const guestValue =
        document.getElementById("guests").value;

    const namePattern =
        /^[A-Za-z]+( [A-Za-z]+)*$/;

    const emailPattern =
        /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

    const phonePattern =
        /^[0-9]{10}$/;


    // Validate Name

    if (!namePattern.test(nameValue) ||
        nameValue.length > 15) {

        showReservationError(
            "Name must contain only alphabets and spaces, maximum 15 characters."
        );

        fullName.focus();
        return;
    }


    // Validate Email

    if (!emailPattern.test(emailValue) ||
        emailValue.length > 100) {

        showReservationError(
            "Please enter a valid email address."
        );

        email.focus();
        return;
    }


    // Validate Phone

    if (!phonePattern.test(phoneValue)) {

        showReservationError(
            "Mobile number must contain exactly 10 digits."
        );

        phone.focus();
        return;
    }


    // Validate Guests

    if (!/^[1-8]$/.test(guestValue)) {

        showReservationError(
            "Please select between 1 and 8 guests."
        );

        return;
    }


    // Validate Date and Time (IST)

    const selectedDateTime = new Date(
        `${reservationDate.value}T${reservationTime.value}:00+05:30`
    );

    if (isNaN(selectedDateTime.getTime()) ||
        selectedDateTime <= new Date()) {

        showReservationError(
            "Please select a valid future date and time."
        );

        return;
    }


    // Validate Special Requests

    if (specialRequests.value.length > 200) {

        showReservationError(
            "Special requests cannot exceed 200 characters."
        );

        return;
    }


    // Prepare Reservation Data

    const reservationData = {

        fullName: nameValue,

        email: emailValue,

        phone: phoneValue,

        guests: Number(guestValue),

        reservationDate: reservationDate.value,

        reservationTime: reservationTime.value,

        specialRequests: specialRequests.value.trim()

    };


    // Loading State

    reservationSubmit.disabled = true;

    reservationSubmit.textContent =
        "Submitting Reservation...";

    reservationMessage.className =
        "reservation-message";

    reservationMessage.textContent =
        "Please wait while we submit your reservation.";


    try {

        // Send Reservation to Backend

        const response = await fetch(
            `${window.SUSHI_CONFIG.API_URL}/reservations`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(reservationData)
            }
        );


        const result = await response.json();


        // Handle Backend Errors

        if (!response.ok || !result.success) {

            throw new Error(
                result.message ||
                "Unable to submit reservation."
            );

        }


        // Successful Reservation

        reservationMessage.className =
            "reservation-message success";

        reservationMessage.textContent =
            `Thank you, ${nameValue}! Your reservation ` +
            `request for ${guestValue} guest(s) has been ` +
            `submitted successfully. ` +
            `Booking status: ${result.reservation.status}. ` +
            `Reservation ID: ${result.reservation.id}`;


        // Reset Form

        reservationForm.reset();

        requestCounter.textContent =
            "0 / 200 characters";

        requestCounter.classList.remove(
            "limit-reached"
        );

        reservationDate.min = getToday();


    } catch (error) {

        if (error instanceof TypeError) {

            showReservationError(
                "Unable to connect to the server. Please try again later."
            );

        } else {

            showReservationError(error.message);

        }

    } finally {

        // Restore Submit Button

        reservationSubmit.disabled = false;

        reservationSubmit.textContent =
            "Reserve Your Table ↗";

    }

});
