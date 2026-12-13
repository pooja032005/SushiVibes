const Reservation = require("../models/Reservation");

const generatePDF = require("../utils/pdfGenerator");

const generateCSV = require("../utils/csvGenerator");


// VALIDATE CALENDAR DATE

function isValidDate(value) {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;

}


// FORMAT DATE

function formatDate(value) {

    if (!value) return "-";

    return new Date(`${value}T00:00:00Z`)
        .toLocaleDateString("en-IN", {

            day: "numeric",

            month: "short",

            year: "numeric",

            timeZone: "UTC"

        });

}


// FORMAT TIME

function formatTime(value) {

    if (!value) return "-";

    const [hours, minutes] =
        value.split(":").map(Number);

    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;

}


// ==========================================
// RESERVATION REPORT
// ==========================================

const getReservationReport = async (req, res) => {

    try {

        const {

            startDate,

            endDate,

            status = "All",

            format = "json"

        } = req.query;


        // VALIDATE REPORT FORMAT

        if (!["json", "pdf", "csv"].includes(format)) {

            return res.status(400).json({

                success: false,

                message: "Invalid report format."

            });

        }


        // VALIDATE DATE RANGE

        if (

            (startDate !== undefined &&
                !isValidDate(startDate)) ||

            (endDate !== undefined &&
                !isValidDate(endDate))

        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid reporting date."

            });

        }


        if (
            startDate &&
            endDate &&
            startDate > endDate
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Start date cannot be after end date."

            });

        }


        // VALIDATE STATUS

        const allowedStatuses = [

            "All",

            "Pending",

            "Confirmed",

            "Rejected",

            "Cancelled"

        ];

        if (!allowedStatuses.includes(status)) {

            return res.status(400).json({

                success: false,

                message: "Invalid reservation status."

            });

        }


        // BUILD DATABASE FILTER

        const filter = {};

        if (startDate || endDate) {

            filter.reservationDate = {};

            if (startDate) {

                filter.reservationDate.$gte =
                    startDate;

            }

            if (endDate) {

                filter.reservationDate.$lte =
                    endDate;

            }

        }

        if (status !== "All") {

            filter.status = status;

        }


        // FETCH RESERVATIONS

        const reservations = await Reservation.find(filter)

            .select(
                "fullName guests reservationDate " +
                "reservationTime status assignedTable"
            )

            .populate(
                "assignedTable",
                "tableNumber capacity section"
            )

            .sort({
                reservationDate: 1,
                reservationTime: 1
            })

            .lean();


        // CALCULATE SUMMARY

        const summary = {

            "Total Reservations": reservations.length,

            "Requested Guests": reservations.reduce(

                (sum, item) => sum + item.guests,

                0

            ),

            "Confirmed": reservations.filter(

                item => item.status === "Confirmed"

            ).length,

            "Pending": reservations.filter(

                item => item.status === "Pending"

            ).length,

            "Rejected": reservations.filter(

                item => item.status === "Rejected"

            ).length,

            "Cancelled": reservations.filter(

                item => item.status === "Cancelled"

            ).length

        };


        // FORMAT REPORT ROWS

        const rows = reservations.map(item => ({

            customer: item.fullName,

            guests: item.guests,

            date: formatDate(item.reservationDate),

            time: formatTime(item.reservationTime),

            table: item.assignedTable?.tableNumber || "-",

            section: item.assignedTable?.section || "-",

            status: item.status

        }));


        const columns = [

            { key: "customer", label: "Customer" },

            { key: "guests", label: "Guests" },

            { key: "date", label: "Dining Date" },

            { key: "time", label: "Dining Time" },

            { key: "table", label: "Table" },

            { key: "section", label: "Section" },

            { key: "status", label: "Status" }

        ];


        // REPORTING PERIOD

        const period = startDate || endDate

            ? `${startDate || "Beginning"} to ${endDate || "No end date"}`

            : "All Time";


        const filename =

            "sushivibes-reservations-" +

            new Date().toISOString().slice(0, 10);


        // PDF EXPORT

        if (format === "pdf") {

            return generatePDF(res, {

                title: "Reservation Report",

                filename,

                period: `${period} | Status: ${status}`,

                summary,

                columns,

                rows

            });

        }


        // CSV EXPORT

        if (format === "csv") {

            const fields = columns.map(column => ({

                label: column.label,

                value: column.key

            }));

            return generateCSV(

                res,

                filename,

                rows,

                fields

            );

        }


        // JSON REPORT PREVIEW

        return res.status(200).json({

            success: true,

            report: "Reservation Report",

            period,

            status,

            summary,

            columns,

            rows

        });

    } catch (error) {

        console.error(
            "Reservation report error:",
            error.message
        );

        if (res.headersSent) {

            return res.destroy(error);

        }

        return res.status(500).json({

            success: false,

            message: "Unable to generate report."

        });

    }

};


module.exports = {

    getReservationReport

};

// ==========================================
// ADVANCED BUSINESS REPORTS
// ==========================================

const getAdvancedReport = async (req, res) => {

    try {

        const { type } = req.params;

        const {
            startDate,
            endDate,
            status = "All",
            format = "json"
        } = req.query;

        const allowedTypes = [
            "customers",
            "tables",
            "analytics",
            "status"
        ];

        const allowedStatuses = [
            "All",
            "Pending",
            "Confirmed",
            "Rejected",
            "Cancelled"
        ];

        if (!allowedTypes.includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid report type."
            });
        }

        if (!["json", "pdf", "csv"].includes(format)) {
            return res.status(400).json({
                success: false,
                message: "Invalid report format."
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid reservation status."
            });
        }

        if (
            (startDate !== undefined && !isValidDate(startDate)) ||
            (endDate !== undefined && !isValidDate(endDate))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid reporting date."
            });
        }

        if (startDate && endDate && startDate > endDate) {
            return res.status(400).json({
                success: false,
                message: "Start date cannot be after end date."
            });
        }


        // DATABASE FILTER

        const filter = {};

        if (startDate || endDate) {

            filter.reservationDate = {};

            if (startDate) {
                filter.reservationDate.$gte = startDate;
            }

            if (endDate) {
                filter.reservationDate.$lte = endDate;
            }

        }

        if (status !== "All") {
            filter.status = status;
        }


        // FETCH MATCHING RESERVATIONS

        const reservations = await Reservation.find(filter)

            .select(
                "fullName email guests reservationDate " +
                "reservationTime status assignedTable durationMinutes")

            .populate(
                "assignedTable",
                "tableNumber capacity section"
            )

            .sort({
                reservationDate: 1,
                reservationTime: 1
            })

            .lean();


        let title = "";
        let summary = {};
        let columns = [];
        let rows = [];


        // COMMON CALCULATIONS

        const total = reservations.length;

        const totalGuests = reservations.reduce(
            (sum, item) => sum + item.guests,
            0
        );

        const confirmed = reservations.filter(
            item => item.status === "Confirmed"
        );

        const cancelled = reservations.filter(
            item => item.status === "Cancelled"
        );

        const percentage = (value, total) => {

            return total
                ? Number((value / total * 100).toFixed(2))
                : 0;

        };


        // ==========================================
        // 1. CUSTOMER RELATIONSHIP REPORT
        // ==========================================

        if (type === "customers") {

            title = "Customer Relationship Report";

            const customerMap = new Map();

            reservations.forEach(item => {

                const email = item.email
                    ?.trim()
                    .toLowerCase();

                if (!email) return;

                if (!customerMap.has(email)) {

                    customerMap.set(email, {

                        customer: item.fullName,
                        reservations: 0,
                        guests: 0,
                        confirmed: 0,
                        cancelled: 0

                    });

                }

                const customer = customerMap.get(email);

                customer.reservations++;

                customer.guests += item.guests;

                if (item.status === "Confirmed") {
                    customer.confirmed++;
                }

                if (item.status === "Cancelled") {
                    customer.cancelled++;
                }

            });


            rows = Array.from(customerMap.values())
                .map(customer => ({

                    ...customer,

                    averagePartySize: Number(
                        (
                            customer.guests /
                            customer.reservations
                        ).toFixed(2)
                    ),

                    segment:

                        customer.reservations >= 5
                            ? "Frequent"

                            : customer.reservations >= 2
                                ? "Returning"
                                : "New"

                }))
                .sort(
                    (a, b) =>
                        b.reservations - a.reservations
                );


            const newCustomers = rows.filter(
                item => item.segment === "New"
            ).length;

            const returningCustomers = rows.filter(
                item => item.reservations >= 2
            ).length;

            const frequentCustomers = rows.filter(
                item => item.segment === "Frequent"
            ).length;


            summary = {

                "Total Customers": rows.length,

                "New Customers": newCustomers,

                "Returning Customers": returningCustomers,

                "Frequent Customers": frequentCustomers,

                "Returning Rate":
                    percentage(
                        returningCustomers,
                        rows.length
                    ) + "%",

                "Requested Guests": totalGuests

            };


            columns = [

                { key: "customer", label: "Customer" },

                { key: "reservations", label: "Reservations" },

                { key: "guests", label: "Guests" },

                { key: "confirmed", label: "Confirmed" },

                { key: "cancelled", label: "Cancelled" },

                { key: "averagePartySize", label: "Avg Party Size" },

                { key: "segment", label: "Segment" }

            ];

        }


        // ==========================================
        // 2. TABLE ALLOCATION REPORT
        // ==========================================

        if (type === "tables") {

            title = "Table Allocation Report";

            const tableMap = new Map();

            const allocated = confirmed.filter(
                item => item.assignedTable?.tableNumber
            );

            allocated.forEach(item => {

                const table = item.assignedTable;

                const key = table.tableNumber;

                if (!tableMap.has(key)) {

                    tableMap.set(key, {

                        table: table.tableNumber,
                        section: table.section,
                        capacity: table.capacity,
                        bookings: 0,
                        guests: 0,
                        reservedMinutes: 0

                    });

                }

                const record = tableMap.get(key);

                record.bookings++;

                record.guests += item.guests;

                const duration = Number(item.durationMinutes);
                record.reservedMinutes +=

                    Number.isFinite(duration) && duration > 0

                        ? duration

                        : 60;

            });


            rows = Array.from(tableMap.values())
                .map(item => ({

                    ...item,

                    reservedHours: Number(
                        (item.reservedMinutes / 60).toFixed(2)
                    )

                }))
                .sort(
                    (a, b) =>
                        a.table.localeCompare(b.table)
                );


            summary = {

                "Tables Used": rows.length,

                "Confirmed Reservations": confirmed.length,

                "Allocated Reservations": allocated.length,

                "Unallocated Reservations":
                    confirmed.length - allocated.length,

                "Allocated Guests": allocated.reduce(
                    (sum, item) => sum + item.guests,
                    0
                ),

                "Total Reserved Hours": Number(
                    (
                        rows.reduce(
                            (sum, item) =>
                                sum + item.reservedMinutes,
                            0
                        ) / 60
                    ).toFixed(2)
                )

            };


            columns = [

                { key: "table", label: "Table" },

                { key: "section", label: "Dining Section" },

                { key: "capacity", label: "Capacity" },

                { key: "bookings", label: "Bookings" },

                { key: "guests", label: "Guests" },

                { key: "reservedHours", label: "Reserved Hours" }

            ];

        }


        // ==========================================
        // 3. BUSINESS ANALYTICS REPORT
        // ==========================================

        if (type === "analytics") {

            title = "Business Analytics Report";

            const monthMap = new Map();

            const timeMap = new Map();

            reservations.forEach(item => {

                const month =
                    item.reservationDate.slice(0, 7);

                if (!monthMap.has(month)) {

                    monthMap.set(month, {

                        month,
                        reservations: 0,
                        guests: 0,
                        confirmed: 0,
                        pending: 0,
                        rejected: 0,
                        cancelled: 0

                    });

                }

                const record = monthMap.get(month);

                record.reservations++;

                record.guests += item.guests;

                if (item.status === "Confirmed") {
                    record.confirmed++;
                }

                if (item.status === "Pending") {
                    record.pending++;
                }

                if (item.status === "Rejected") {
                    record.rejected++;
                }

                if (item.status === "Cancelled") {
                    record.cancelled++;
                }

                const time = item.reservationTime;

                timeMap.set(
                    time,
                    (timeMap.get(time) || 0) + 1
                );

            });


            rows = Array.from(monthMap.values())
                .map(item => ({

                    ...item,

                    confirmationRate:

                        percentage(
                            item.confirmed,
                            item.reservations
                        ) + "%"

                }))
                .sort(
                    (a, b) =>
                        a.month.localeCompare(b.month)
                );


            const peakTime = Array.from(timeMap.entries())
                .sort((a, b) => b[1] - a[1])[0];


            summary = {

                "Total Reservations": total,

                "Requested Guests": totalGuests,

                "Confirmed Reservations": confirmed.length,

                "Confirmation Rate":
                    percentage(confirmed.length, total) + "%",

                "Average Party Size": total

                    ? Number(
                        (totalGuests / total).toFixed(2)
                    )

                    : 0,

                "Peak Requested Time":

                    peakTime
                        ? formatTime(peakTime[0])
                        : "No data"

            };


            columns = [

                { key: "month", label: "Month" },

                { key: "reservations", label: "Reservations" },

                { key: "guests", label: "Guests" },

                { key: "confirmed", label: "Confirmed" },

                { key: "pending", label: "Pending" },

                { key: "rejected", label: "Rejected" },

                { key: "cancelled", label: "Cancelled" },

                { key: "confirmationRate", label: "Confirm Rate" }

            ];

        }


        // ==========================================
        // 4. RESERVATION STATUS REPORT
        // ==========================================

        if (type === "status") {

            title = "Reservation Status Report";

            const statuses = [

                "Pending",

                "Confirmed",

                "Rejected",

                "Cancelled"

            ];


            rows = statuses.map(currentStatus => {

                const matching = reservations.filter(
                    item => item.status === currentStatus
                );

                return {

                    status: currentStatus,

                    reservations: matching.length,

                    guests: matching.reduce(
                        (sum, item) => sum + item.guests,
                        0
                    ),

                    percentage:

                        percentage(
                            matching.length,
                            total
                        ) + "%"

                };

            });


            summary = {

                "Total Reservations": total,

                "Requested Guests": totalGuests,

                "Confirmed": confirmed.length,

                "Cancelled": cancelled.length,

                "Confirmation Rate":

                    percentage(
                        confirmed.length,
                        total
                    ) + "%",

                "Cancellation Rate":

                    percentage(
                        cancelled.length,
                        total
                    ) + "%"

            };


            columns = [

                { key: "status", label: "Status" },

                { key: "reservations", label: "Reservations" },

                { key: "guests", label: "Requested Guests" },

                { key: "percentage", label: "Percentage" }

            ];

        }


        // ==========================================
        // COMMON REPORT EXPORT SYSTEM
        // ==========================================

        const period = startDate || endDate

            ? `${startDate || "Beginning"} to ${endDate || "No end date"}`

            : "All Time";


        const filename =

            `sushivibes-${type}-` +

            new Date().toISOString().slice(0, 10);


        // PDF DOWNLOAD

        if (format === "pdf") {

            return generatePDF(res, {

                title,

                filename,

                period: `${period} | Status: ${status}`,

                summary,

                columns,

                rows

            });

        }


        // CSV DOWNLOAD

        if (format === "csv") {

            const fields = columns.map(column => ({

                label: column.label,

                value: column.key

            }));

            return generateCSV(
                res,
                filename,
                rows,
                fields
            );

        }


        // JSON PREVIEW

        return res.status(200).json({

            success: true,

            report: title,

            period,

            status,

            summary,

            columns,

            rows

        });


    } catch (error) {

        console.error(
            "Advanced report error:",
            error.message
        );

        if (res.headersSent) {

            return res.destroy(error);

        }

        return res.status(500).json({

            success: false,

            message: "Unable to generate advanced report."

        });

    }

};


// EXPORT ALL REPORT CONTROLLERS

module.exports = {

    getReservationReport,

    getAdvancedReport

};