const Reservation = require("../models/Reservation");

const Table = require("../models/Table");

const TableBooking = require("../models/TableBooking");


// ==========================================
// VALIDATE DATE
// ==========================================

function isValidDate(value) {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );

}


// ==========================================
// RESTAURANT ANALYTICS
// ==========================================

const getAnalytics = async (req, res) => {

    try {

        const { startDate, endDate } = req.query;

        const match = {};


        // VALIDATE DATE FILTERS

        if (
            (startDate !== undefined && !isValidDate(startDate)) ||
            (endDate !== undefined && !isValidDate(endDate))
        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid date range."

            });

        }

        if (startDate && endDate && startDate > endDate) {

            return res.status(400).json({

                success: false,

                message: "Start date cannot be after end date."

            });

        }


        // APPLY RESERVATION DATE FILTER

        if (startDate || endDate) {

            match.reservationDate = {};

            if (startDate) {

                match.reservationDate.$gte = startDate;

            }

            if (endDate) {

                match.reservationDate.$lte = endDate;

            }

        }


        // ==================================
        // MONGODB AGGREGATION
        // ==================================

        const [analytics] = await Reservation.aggregate([

            {
                $match: match
            },

            {
                $facet: {

                    // SUMMARY STATISTICS

                    summary: [

                        {
                            $group: {

                                _id: null,

                                totalReservations: {
                                    $sum: 1
                                },

                                totalGuests: {
                                    $sum: "$guests"
                                },

                                averagePartySize: {
                                    $avg: "$guests"
                                },

                                confirmedGuests: {

                                    $sum: {

                                        $cond: [

                                            {
                                                $eq: [
                                                    "$status",
                                                    "Confirmed"
                                                ]
                                            },

                                            "$guests",

                                            0

                                        ]

                                    }

                                }

                            }
                        }

                    ],


                    // RESERVATION STATUS

                    statusDistribution: [

                        {
                            $group: {

                                _id: "$status",

                                count: {
                                    $sum: 1
                                }

                            }
                        },

                        {
                            $sort: {
                                count: -1
                            }
                        }

                    ],


                    // MONTHLY RESERVATION TREND

                    monthlyTrend: [

                        {
                            $group: {

                                _id: {

                                    $substrBytes: [
                                        "$reservationDate",
                                        0,
                                        7
                                    ]

                                },

                                reservations: {
                                    $sum: 1
                                },

                                guests: {
                                    $sum: "$guests"
                                }

                            }
                        },

                        {
                            $sort: {
                                _id: 1
                            }
                        }

                    ],


                    // DAILY RESERVATION TREND

                    dailyTrend: [

                        {
                            $group: {

                                _id: "$reservationDate",

                                reservations: {
                                    $sum: 1
                                }

                            }
                        },

                        {
                            $sort: {
                                _id: 1
                            }
                        }

                    ],


                    // PEAK DINING HOURS

                    peakHours: [

                        {
                            $group: {

                                _id: "$reservationTime",

                                reservations: {
                                    $sum: 1
                                },

                                guests: {
                                    $sum: "$guests"
                                }

                            }
                        },

                        {
                            $sort: {
                                _id: 1
                            }
                        }

                    ],


                    // PARTY SIZE DISTRIBUTION

                    partySizeDistribution: [

                        {
                            $group: {

                                _id: "$guests",

                                reservations: {
                                    $sum: 1
                                }

                            }
                        },

                        {
                            $sort: {
                                _id: 1
                            }
                        }

                    ],


                    // WEEKDAY BOOKING PATTERNS

                    weekdayDistribution: [

                        {
                            $addFields: {

                                bookingDay: {

                                    $dayOfWeek: {

                                        $dateFromString: {

                                            dateString:
                                                "$reservationDate",

                                            format: "%Y-%m-%d",

                                            timezone: "UTC"

                                        }

                                    }

                                }

                            }
                        },

                        {
                            $group: {

                                _id: "$bookingDay",

                                reservations: {
                                    $sum: 1
                                }

                            }
                        },

                        {
                            $sort: {
                                _id: 1
                            }
                        }

                    ],


                    // DINING SECTION POPULARITY

                    diningSections: [

                        {
                            $match: {

                                status: "Confirmed",

                                assignedTable: {
                                    $ne: null
                                }

                            }
                        },

                        {
                            $lookup: {

                                from: "tables",

                                localField: "assignedTable",

                                foreignField: "_id",

                                as: "tableDetails"

                            }
                        },

                        {
                            $unwind: "$tableDetails"
                        },

                        {
                            $group: {

                                _id: "$tableDetails.section",

                                reservations: {
                                    $sum: 1
                                },

                                guests: {
                                    $sum: "$guests"
                                }

                            }
                        },

                        {
                            $sort: {
                                reservations: -1
                            }
                        }

                    ]

                }

            }

        ]);


        // ==================================
        // PREPARE SUMMARY
        // ==================================

        const summary = analytics.summary[0] || {

            totalReservations: 0,

            totalGuests: 0,

            averagePartySize: 0,

            confirmedGuests: 0

        };


        const statusCounts = {

            Pending: 0,

            Confirmed: 0,

            Rejected: 0,

            Cancelled: 0

        };


        analytics.statusDistribution.forEach(item => {

            statusCounts[item._id] = item.count;

        });


        const total = summary.totalReservations;


        const confirmationRate = total

            ? Number(
                (
                    statusCounts.Confirmed / total * 100
                ).toFixed(2)
            )

            : 0;


        const cancellationRate = total

            ? Number(
                (
                    statusCounts.Cancelled / total * 100
                ).toFixed(2)
            )

            : 0;


        const rejectionRate = total

            ? Number(
                (
                    statusCounts.Rejected / total * 100
                ).toFixed(2)
            )

            : 0;


        // FIND PEAK DINING TIME

        const peakTime = [...analytics.peakHours]

            .sort(
                (a, b) =>
                    b.reservations - a.reservations ||
                    a._id.localeCompare(b._id)
            )[0];


        // ==================================
        // TABLE BOOKING ANALYTICS
        // ==================================

        const tables = await Table.find()
            .sort({ tableNumber: 1 })
            .lean();


        const slotMatch = {};


        if (startDate || endDate) {

            slotMatch.slotStart = {};

            if (startDate) {

                slotMatch.slotStart.$gte = new Date(
                    `${startDate}T00:00:00+05:30`
                );

            }

            if (endDate) {

                slotMatch.slotStart.$lt = new Date(

                    new Date(
                        `${endDate}T00:00:00+05:30`
                    ).getTime() + 24 * 60 * 60 * 1000

                );

            }

        }


        const tableBookings = await TableBooking.aggregate([

            {
                $match: slotMatch
            },

            {
                $group: {

                    _id: "$table",

                    bookedSlots: {
                        $sum: 1
                    },

                    reservations: {
                        $addToSet: "$reservation"
                    }

                }
            }

        ]);


        const tableUsage = tables.map(table => {

            const booking = tableBookings.find(

                item =>
                    item._id.toString() ===
                    table._id.toString()

            );


            return {

                tableNumber: table.tableNumber,

                capacity: table.capacity,

                section: table.section,

                reservations:
                    booking?.reservations.length || 0,

                bookedHours:
                    (booking?.bookedSlots || 0) * 0.5

            };

        });


        // ==================================
        // FORMAT WEEKDAY DATA
        // ==================================

        const weekdays = [

            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday"

        ];


        const weekdayDistribution = weekdays.map(
            (day, index) => {

                const item =
                    analytics.weekdayDistribution.find(
                        value => value._id === index + 1
                    );

                return {

                    day,

                    reservations: item?.reservations || 0

                };

            }
        );


        // ==================================
        // SEND ANALYTICS RESPONSE
        // ==================================

        res.status(200).json({

            success: true,

            filters: {

                startDate: startDate || null,

                endDate: endDate || null

            },

            summary: {

                totalReservations: total,

                totalGuests: summary.totalGuests,

                confirmedGuests: summary.confirmedGuests,

                averagePartySize: Number(
                    summary.averagePartySize.toFixed(2)
                ),

                confirmationRate,

                cancellationRate,

                rejectionRate,

                peakDiningTime: peakTime?._id || null,

                peakTimeReservations:
                    peakTime?.reservations || 0,

                totalTables: tables.length,

                totalSeats: tables.reduce(

                    (sum, table) =>
                        sum + table.capacity,

                    0

                )

            },

            statusDistribution: statusCounts,

            monthlyTrend: analytics.monthlyTrend,

            dailyTrend: analytics.dailyTrend,

            peakHours: analytics.peakHours,

            partySizeDistribution:
                analytics.partySizeDistribution,

            weekdayDistribution,

            diningSections: analytics.diningSections,

            tableUsage

        });

    } catch (error) {

        console.error(
            "Analytics error:",
            error.message
        );

        res.status(500).json({

            success: false,

            message: "Unable to load restaurant analytics."

        });

    }

};


module.exports = {

    getAnalytics

};