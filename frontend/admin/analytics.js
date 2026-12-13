// ==========================================
// SUSHIVIBES BUSINESS ANALYTICS
// ==========================================

const API_URL = window.SUSHI_CONFIG.API_URL;
const token = sessionStorage.getItem("sushiAdminToken");

const pageStatus = document.getElementById("pageStatus");

const pageContent = document.getElementById("pageContent");

const startDate = document.getElementById("startDate");

const endDate = document.getElementById("endDate");

const analyticsMessage =
    document.getElementById("analyticsMessage");

const refreshButton =
    document.getElementById("refreshButton");

const applyButton =
    document.getElementById("applyFilters");

const resetButton =
    document.getElementById("resetFilters");


let busy = false;

let charts = {};


// ==========================================
// CHART THEME
// ==========================================

const COLORS = {

    gold: "#c5a477",

    green: "#86d3a0",

    red: "#d57878",

    grey: "#888888",

    cream: "#f3e9d8",

    muted: "#aaa99e",

    grid: "rgba(170, 169, 158, 0.12)"

};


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
            result.message || "Unable to retrieve analytics."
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

        document.getElementById(
            "adminUsername"
        ).textContent = result.admin.username;

        if (typeof Chart === "undefined") {

            throw new Error(
                "Chart.js not loaded. Check admin/vendor/chart.umd.js."
            );

        }

        Chart.defaults.color = COLORS.muted;

        Chart.defaults.font.family = "Arial, sans-serif";

        pageStatus.hidden = true;

        pageContent.hidden = false;

        await loadAnalytics();

    } catch (error) {

        pageStatus.textContent = error.message;

    }

}


// ==========================================
// MESSAGES
// ==========================================

function showMessage(message, type) {

    analyticsMessage.textContent = message;

    analyticsMessage.className =
        `reservation-message ${type}`;

}


// ==========================================
// FETCH ANALYTICS
// ==========================================

async function loadAnalytics() {

    if (busy) return;

    if (
        startDate.value &&
        endDate.value &&
        startDate.value > endDate.value
    ) {

        showMessage(
            "Start date cannot be after end date.",
            "error"
        );

        return;

    }

    busy = true;

    refreshButton.disabled = true;

    applyButton.disabled = true;

    resetButton.disabled = true;

    startDate.disabled = true;

    endDate.disabled = true;

    refreshButton.textContent = "Loading...";

    try {

        const params = new URLSearchParams();

        if (startDate.value) {

            params.set("startDate", startDate.value);

        }

        if (endDate.value) {

            params.set("endDate", endDate.value);

        }

        const query = params.toString();

        const endpoint = query
            ? `/analytics?${query}`
            : "/analytics";

        const result = await apiRequest(endpoint);

        updateKPIs(result.summary);

        renderAllCharts(result);

        renderTablePerformance(result.tableUsage);

        renderBusinessInsights(result);

        const period = query

            ? `${startDate.value || "Beginning"} to ${endDate.value || "Latest"}`

            : "All time";

        showMessage(

            `Analytics loaded successfully. Reporting period: ${period}.`,

            "success"

        );

    } catch (error) {

        showMessage(error.message, "error");

    } finally {

        busy = false;

        refreshButton.disabled = false;

        applyButton.disabled = false;

        resetButton.disabled = false;

        startDate.disabled = false;

        endDate.disabled = false;

        refreshButton.textContent = "↻ Refresh";

    }

}


// ==========================================
// FORMATTERS
// ==========================================

function formatTime(time) {

    if (!time) return "—";

    const [hours, minutes] =
        time.split(":").map(Number);

    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;

}


function formatMonth(month) {

    return new Date(`${month}-01T00:00:00Z`)
        .toLocaleDateString("en-IN", {

            month: "short",

            year: "numeric",

            timeZone: "UTC"

        });

}


function formatDate(date) {

    return new Date(`${date}T00:00:00Z`)
        .toLocaleDateString("en-IN", {

            day: "numeric",

            month: "short",

            year: "numeric",

            timeZone: "UTC"

        });

}


// ==========================================
// KPI CARDS
// ==========================================

function updateKPIs(summary) {

    const values = {

        totalReservations:
            summary.totalReservations,

        totalGuests:
            summary.totalGuests,

        confirmationRate:
            `${summary.confirmationRate}%`,

        cancellationRate:
            `${summary.cancellationRate}%`,

        averagePartySize:
            summary.averagePartySize,

        peakDiningTime:
            formatTime(summary.peakDiningTime)

    };

    Object.entries(values).forEach(([id, value]) => {

        document.getElementById(id).textContent = value;

    });

    document.getElementById(
        "peakTimeDescription"
    ).textContent = summary.peakDiningTime

        ? `${summary.peakTimeReservations} reservation requests`

        : "No reservation data available";

}


// ==========================================
// COMMON CHART OPTIONS
// ==========================================

function chartOptions(showLegend = false) {

    return {

        responsive: true,

        maintainAspectRatio: false,

        animation: {

            duration: 650

        },

        plugins: {

            legend: {

                display: showLegend,

                position: "bottom",

                labels: {

                    color: COLORS.muted,

                    padding: 18,

                    usePointStyle: true

                }

            },

            tooltip: {

                backgroundColor: "#242b24",

                titleColor: COLORS.cream,

                bodyColor: COLORS.cream,

                borderColor: COLORS.gold,

                borderWidth: 1,

                padding: 12

            }

        }

    };

}


function cartesianOptions(showLegend = false) {

    return {

        ...chartOptions(showLegend),

        scales: {

            x: {

                grid: {

                    display: false

                },

                ticks: {

                    color: COLORS.muted

                }

            },

            y: {

                beginAtZero: true,

                grid: {

                    color: COLORS.grid

                },

                ticks: {

                    color: COLORS.muted,

                    precision: 0

                }

            }

        }

    };

}


// ==========================================
// EMPTY CHART MESSAGE
// ==========================================

const emptyChartPlugin = {

    id: "emptyChart",

    afterDraw(chart) {

        const hasData = chart.data.datasets.some(

            dataset => dataset.data.some(
                value => Number(value) > 0
            )

        );

        if (hasData) return;

        const area = chart.chartArea;

        if (!area) return;

        const ctx = chart.ctx;

        ctx.save();

        ctx.fillStyle = COLORS.muted;

        ctx.font = "14px Arial";

        ctx.textAlign = "center";

        ctx.textBaseline = "middle";

        ctx.fillText(

            "No data for selected period",

            (area.left + area.right) / 2,

            (area.top + area.bottom) / 2

        );

        ctx.restore();

    }

};


// ==========================================
// CREATE OR REPLACE CHART
// ==========================================

function createChart(id, config) {

    if (charts[id]) {

        charts[id].destroy();

    }

    const canvas = document.getElementById(id);

    charts[id] = new Chart(canvas, {

        ...config,

        plugins: [emptyChartPlugin]

    });

}


// ==========================================
// MONTHLY TREND
// ==========================================

function renderMonthlyChart(data) {

    createChart("monthlyChart", {

        type: "line",

        data: {

            labels: data.map(
                item => formatMonth(item._id)
            ),

            datasets: [

                {

                    label: "Reservations",

                    data: data.map(
                        item => item.reservations
                    ),

                    borderColor: COLORS.gold,

                    backgroundColor:
                        "rgba(197, 164, 119, 0.12)",

                    fill: true,

                    tension: 0.3,

                    borderWidth: 2,

                    pointRadius: 4,

                    pointBackgroundColor: COLORS.gold

                },

                {

                    label: "Requested Guests",

                    data: data.map(
                        item => item.guests
                    ),

                    borderColor: COLORS.green,

                    tension: 0.3,

                    borderWidth: 2,

                    pointRadius: 4,

                    pointBackgroundColor: COLORS.green

                }

            ]

        },

        options: cartesianOptions(true)

    });

}


// ==========================================
// STATUS DISTRIBUTION
// ==========================================

function renderStatusChart(data) {

    createChart("statusChart", {

        type: "doughnut",

        data: {

            labels: [

                "Confirmed",

                "Pending",

                "Cancelled",

                "Rejected"

            ],

            datasets: [{

                data: [

                    data.Confirmed,

                    data.Pending,

                    data.Cancelled,

                    data.Rejected

                ],

                backgroundColor: [

                    COLORS.green,

                    COLORS.gold,

                    COLORS.red,

                    COLORS.grey

                ],

                borderColor: "#1b201b",

                borderWidth: 4,

                hoverOffset: 6

            }]

        },

        options: {

            ...chartOptions(true),

            cutout: "72%"

        }

    });

}


// ==========================================
// PEAK DINING HOURS
// ==========================================

function renderPeakHoursChart(data) {

    const slots = [

        "12:00", "12:30",

        "13:00", "13:30", "14:00",

        "18:00", "18:30",

        "19:00", "19:30",

        "20:00", "20:30", "21:00"

    ];

    const counts = slots.map(time => {

        const item = data.find(
            value => value._id === time
        );

        return item?.reservations || 0;

    });

    const maximum = Math.max(0, ...counts);

    createChart("peakHoursChart", {

        type: "bar",

        data: {

            labels: slots.map(formatTime),

            datasets: [{

                label: "Reservations",

                data: counts,

                backgroundColor: counts.map(

                    count => count === maximum && maximum > 0

                        ? COLORS.gold

                        : "rgba(197, 164, 119, 0.35)"

                ),

                borderRadius: 5

            }]

        },

        options: cartesianOptions()

    });

}


// ==========================================
// WEEKDAY PATTERNS
// ==========================================

function renderWeekdayChart(data) {

    createChart("weekdayChart", {

        type: "bar",

        data: {

            labels: data.map(
                item => item.day.slice(0, 3)
            ),

            datasets: [{

                label: "Reservations",

                data: data.map(
                    item => item.reservations
                ),

                backgroundColor: COLORS.green,

                borderRadius: 5

            }]

        },

        options: cartesianOptions()

    });

}


// ==========================================
// PARTY SIZE DISTRIBUTION
// ==========================================

function renderPartySizeChart(data) {

    const sizes = [1, 2, 3, 4, 5, 6, 7, 8];

    createChart("partySizeChart", {

        type: "bar",

        data: {

            labels: sizes.map(
                size => `${size} ${size === 1 ? "Guest" : "Guests"}`
            ),

            datasets: [{

                label: "Reservations",

                data: sizes.map(size => {

                    const item = data.find(
                        value => value._id === size
                    );

                    return item?.reservations || 0;

                }),

                backgroundColor: COLORS.gold,

                borderRadius: 5

            }]

        },

        options: cartesianOptions()

    });

}


// ==========================================
// DINING SECTIONS
// ==========================================

function renderSectionChart(data) {

    const sections = [

        "Couple Dining",

        "Family Dining",

        "Group Dining",

        "Premium Dining"

    ];

    createChart("sectionChart", {

        type: "doughnut",

        data: {

            labels: sections,

            datasets: [{

                data: sections.map(section => {

                    const item = data.find(
                        value => value._id === section
                    );

                    return item?.reservations || 0;

                }),

                backgroundColor: [

                    "#c5a477",

                    "#86d3a0",

                    "#b28d78",

                    "#8295ad"

                ],

                borderColor: "#1b201b",

                borderWidth: 4

            }]

        },

        options: {

            ...chartOptions(true),

            cutout: "65%"

        }

    });

}


// ==========================================
// TABLE USAGE
// ==========================================

function renderTableUsageChart(data) {

    createChart("tableUsageChart", {

        type: "bar",

        data: {

            labels: data.map(
                item => item.tableNumber
            ),

            datasets: [{

                label: "Reserved Hours",

                data: data.map(
                    item => item.bookedHours
                ),

                backgroundColor: COLORS.gold,

                borderRadius: 5

            }]

        },

        options: {

            ...chartOptions(),

            indexAxis: "y",

            scales: {

                x: {

                    beginAtZero: true,

                    grid: {

                        color: COLORS.grid

                    },

                    title: {

                        display: true,

                        text: "Reserved Hours"

                    }

                },

                y: {

                    grid: {

                        display: false

                    }

                }

            }

        }

    });

}


// ==========================================
// DAILY RESERVATION TREND
// ==========================================

function renderDailyChart(data) {

    createChart("dailyChart", {

        type: "line",

        data: {

            labels: data.map(
                item => formatDate(item._id)
            ),

            datasets: [{

                label: "Reservations",

                data: data.map(
                    item => item.reservations
                ),

                borderColor: COLORS.green,

                backgroundColor:
                    "rgba(134, 211, 160, 0.10)",

                fill: true,

                tension: 0.3,

                pointRadius: 4,

                pointBackgroundColor: COLORS.green,

                borderWidth: 2

            }]

        },

        options: cartesianOptions()

    });

}


// ==========================================
// RENDER ALL CHARTS
// ==========================================

function renderAllCharts(data) {

    renderMonthlyChart(data.monthlyTrend);

    renderStatusChart(data.statusDistribution);

    renderPeakHoursChart(data.peakHours);

    renderWeekdayChart(data.weekdayDistribution);

    renderPartySizeChart(data.partySizeDistribution);

    renderSectionChart(data.diningSections);

    renderTableUsageChart(data.tableUsage);

    renderDailyChart(data.dailyTrend);

}


// ==========================================
// TABLE PERFORMANCE REPORT
// ==========================================

function renderTablePerformance(data) {

    const body = document.getElementById(
        "tablePerformanceBody"
    );

    body.replaceChildren();

    data.forEach(table => {

        const row = document.createElement("tr");

        const values = [

            table.tableNumber,

            `${table.capacity} guests`,

            table.section,

            table.reservations,

            `${table.bookedHours} hrs`

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        body.appendChild(row);

    });

}

// ==========================================
// SMART BUSINESS INSIGHTS ENGINE
// ==========================================

function generateBusinessInsights(data) {

    const insights = [];

    const summary = data.summary;

    const total = summary.totalReservations;

    // Minimum sample size for recommendations
    const sufficientData = total >= 10;


    // ======================================
    // NO RESERVATION DATA
    // ======================================

    if (total === 0) {

        return [{

            icon: "◎",

            title: "No Reservation Data",

            type: "neutral",

            finding:
                "No reservations were found for the selected period.",

            action:
                "Select a different date range or collect more reservation data."

        }];

    }


    // ======================================
    // 1. PEAK DINING DEMAND
    // ======================================

    if (summary.peakDiningTime) {

        const percentage = (
            summary.peakTimeReservations / total * 100
        ).toFixed(1);

        insights.push({

            icon: "◷",

            title: "Peak Dining Demand",

            type: "neutral",

            finding:
                `${formatTime(summary.peakDiningTime)} is the most requested dining slot, with ${summary.peakTimeReservations} requests (${percentage}% of total reservations).`,

            action: sufficientData

                ? "Review staffing and table availability during this high-demand dining period."

                : "Continue collecting reservations before changing staffing schedules."

        });

    }


    // ======================================
    // 2. CUSTOMER PARTY SIZE
    // ======================================

    const popularParty = [...data.partySizeDistribution]
        .sort((a, b) =>
            b.reservations - a.reservations ||
            a._id - b._id
        )[0];

    if (popularParty) {

        let recommendedCapacity;

        if (popularParty._id <= 2) {

            recommendedCapacity = 2;

        } else if (popularParty._id <= 4) {

            recommendedCapacity = 4;

        } else if (popularParty._id <= 6) {

            recommendedCapacity = 6;

        } else {

            recommendedCapacity = 8;

        }

        insights.push({

            icon: "♧",

            title: "Customer Group Patterns",

            type: "neutral",

            finding:
                `Groups of ${popularParty._id} guests have the highest request count (${popularParty.reservations} reservations). The average party size is ${summary.averagePartySize}.`,

            action: sufficientData

                ? `Review the availability of ${recommendedCapacity}-seater tables to accommodate common group sizes.`

                : "Monitor group sizes as additional reservations are collected."

        });

    }


    // ======================================
    // 3. POPULAR DINING DAY
    // ======================================

    const popularDay = [...data.weekdayDistribution]
        .sort((a, b) =>
            b.reservations - a.reservations
        )[0];

    if (popularDay && popularDay.reservations > 0) {

        insights.push({

            icon: "▦",

            title: "Popular Dining Day",

            type: "neutral",

            finding:
                `${popularDay.day} has the highest recorded demand, with ${popularDay.reservations} reservation requests.`,

            action: sufficientData

                ? "Review staffing, ingredient preparation and seating requirements for this dining day."

                : "Collect data across several weeks before identifying a reliable weekly pattern."

        });

    }


    // ======================================
    // 4. CANCELLATION MONITORING
    // ======================================

    const cancellationRate = summary.cancellationRate;

    insights.push({

        icon: "!",

        title: "Cancellation Monitoring",

        type: !sufficientData

            ? "neutral"

            : cancellationRate >= 20

                ? "warning"

                : "positive",

        finding:
            `${cancellationRate}% of reservation requests are currently cancelled.`,

        action: !sufficientData

            ? "The sample size is small. Continue monitoring cancellations."

            : cancellationRate >= 20

                ? "Investigate cancellation reasons and consider introducing reservation reminders."

                : "Continue monitoring cancellation trends and maintain clear booking communication."

    });


    // ======================================
    // 5. CONFIRMATION PERFORMANCE
    // ======================================

    const confirmationRate = summary.confirmationRate;

    const pending = data.statusDistribution.Pending || 0;

    insights.push({

        icon: "✓",

        title: "Reservation Confirmation",

        type: sufficientData && confirmationRate >= 80

            ? "positive"

            : "neutral",

        finding:
            `The current confirmation rate is ${confirmationRate}%, with ${pending} pending reservation requests.`,

        action: pending > 0

            ? "Review pending requests and confirm or reject them according to table availability."

            : "Continue processing incoming reservation requests promptly."

    });


    // ======================================
    // 6. TABLE PERFORMANCE
    // ======================================

    const popularTable = [...data.tableUsage]
        .sort((a, b) =>
            b.bookedHours - a.bookedHours
        )[0];

    if (popularTable && popularTable.bookedHours > 0) {

        insights.push({

            icon: "▤",

            title: "Table Performance",

            type: "neutral",

            finding:
                `${popularTable.tableNumber} has the highest reserved usage, with ${popularTable.bookedHours} booked hours.`,

            action:
                "Review booking distribution among tables of similar capacity. Higher reserved hours may reflect the automatic allocation order."

        });

    }


    // ======================================
    // 7. DINING SECTION DISTRIBUTION
    // ======================================

    const popularSection = [...data.diningSections]
        .sort((a, b) =>
            b.reservations - a.reservations
        )[0];

    if (popularSection) {

        insights.push({

            icon: "◇",

            title: "Dining Section Performance",

            type: "neutral",

            finding:
                `${popularSection._id} has the highest number of confirmed table assignments (${popularSection.reservations} reservations).`,

            action:
                "Review seating capacity in this section. Assigned sections do not necessarily represent direct customer preferences."

        });

    }


    // ======================================
    // 8. PENDING RESERVATION ALERT
    // ======================================

    if (pending > 0) {

        insights.push({

            icon: "◉",

            title: "Pending Reservation Alert",

            type: "warning",

            finding:
                `${pending} reservation requests are awaiting an administrator decision.`,

            action:
                "Open the Reservations page and review pending requests."

        });

    }


    // ======================================
    // 9. MONTHLY RESERVATION GROWTH
    // ======================================

    const months = [...data.monthlyTrend]
        .sort((a, b) =>
            a._id.localeCompare(b._id)
        );

    if (months.length >= 2) {

        const current = months[months.length - 1];

        const previous = months[months.length - 2];

        const [year, month] = previous._id
            .split("-")
            .map(Number);

        const nextMonth = new Date(
            Date.UTC(year, month, 1)
        ).toISOString().slice(0, 7);

        // Compare only consecutive recorded months

        if (
            current._id === nextMonth &&
            previous.reservations > 0
        ) {

            const growth = (
                (current.reservations -
                    previous.reservations) /
                previous.reservations
            ) * 100;

            insights.push({

                icon: "↗",

                title: "Monthly Reservation Change",

                type: "neutral",

                finding:
                    `${formatMonth(current._id)} has ${Math.abs(growth).toFixed(1)}% ${growth >= 0 ? "more" : "fewer"} reservation requests than ${formatMonth(previous._id)}.`,

                action:
                    "Compare complete months with similar reporting coverage before making business decisions."

            });

        }

    }


    return insights;

}

// ==========================================
// RENDER BUSINESS INSIGHTS
// ==========================================

function renderBusinessInsights(data) {

    const container = document.getElementById(
        "businessInsights"
    );

    const summaryElement = document.getElementById(
        "insightSummary"
    );

    container.replaceChildren();

    const insights = generateBusinessInsights(data);

    const total = data.summary.totalReservations;

    const alerts = insights.filter(
        insight => insight.type === "warning"
    ).length;


    // SUMMARY MESSAGE

    if (total === 0) {

        summaryElement.textContent =
            "No reservations available for analysis.";

    } else {

        summaryElement.textContent =
            `${total} reservation requests analyzed. ` +
            `${insights.length} insights generated, ` +
            `including ${alerts} attention alerts.` +
            (total < 10
                ? " Limited dataset: findings are preliminary."
                : "");

    }


    // CREATE INSIGHT CARDS

    insights.forEach(insight => {

        const card = document.createElement("article");

        card.className =
            `insight-card ${insight.type}`;


        // CARD HEADER

        const header = document.createElement("div");

        header.className = "insight-card-header";

        const icon = document.createElement("div");

        icon.className = "insight-icon";

        icon.textContent = insight.icon;

        icon.setAttribute("aria-hidden", "true");

        const title = document.createElement("h3");

        title.textContent = insight.title;

        header.append(icon, title);


        // ANALYTICAL FINDING

        const finding = document.createElement("p");

        finding.className = "insight-finding";

        finding.textContent = insight.finding;


        // RECOMMENDED ACTION

        const action = document.createElement("div");

        action.className = "insight-action";

        const label = document.createElement("p");

        label.className = "insight-action-label";

        label.textContent = "RECOMMENDED ACTION";

        const recommendation =
            document.createElement("p");

        recommendation.textContent = insight.action;

        action.append(label, recommendation);


        // APPEND COMPLETE CARD

        card.append(header, finding, action);

        container.appendChild(card);

    });

}

// ==========================================
// EVENT LISTENERS
// ==========================================

applyButton.addEventListener(

    "click",

    loadAnalytics

);


refreshButton.addEventListener(

    "click",

    loadAnalytics

);


resetButton.addEventListener("click", () => {

    startDate.value = "";

    endDate.value = "";

    loadAnalytics();

});


document.getElementById("logoutButton")
    .addEventListener("click", logout);


// INITIALIZE APPLICATION

verifyAdmin();