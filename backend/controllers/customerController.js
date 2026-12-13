const Reservation = require("../models/Reservation");


// ==========================================
// CUSTOMER DIRECTORY
// ==========================================

const getCustomers = async (req, res) => {

    try {

        const customers = await Reservation.aggregate([

            // NORMALIZE EMAIL ADDRESS

            {
                $addFields: {

                    normalizedEmail: {

                        $toLower: {

                            $trim: {
                                input: {
                                    $ifNull: ["$email", ""]
                                }
                            }

                        }

                    }

                }
            },

            {
                $match: {
                    normalizedEmail: {
                        $ne: ""
                    }
                }
            },


            // SORT LATEST RECORD FIRST

            {
                $sort: {
                    createdAt: -1,
                    _id: -1
                }
            },


            // GROUP RESERVATIONS BY CUSTOMER

            {
                $group: {

                    _id: "$normalizedEmail",

                    fullName: {
                        $first: "$fullName"
                    },

                    phone: {
                        $first: "$phone"
                    },

                    totalReservations: {
                        $sum: 1
                    },

                    totalGuests: {
                        $sum: "$guests"
                    },

                    averagePartySize: {
                        $avg: "$guests"
                    },

                    firstBooking: {
                        $min: "$createdAt"
                    },

                    latestBooking: {
                        $max: "$createdAt"
                    },

                    confirmedReservations: {

                        $sum: {

                            $cond: [
                                {
                                    $eq: [
                                        "$status",
                                        "Confirmed"
                                    ]
                                },
                                1,
                                0
                            ]

                        }

                    },

                    pendingReservations: {

                        $sum: {

                            $cond: [
                                {
                                    $eq: [
                                        "$status",
                                        "Pending"
                                    ]
                                },
                                1,
                                0
                            ]

                        }

                    },

                    cancelledReservations: {

                        $sum: {

                            $cond: [
                                {
                                    $eq: [
                                        "$status",
                                        "Cancelled"
                                    ]
                                },
                                1,
                                0
                            ]

                        }

                    },

                    rejectedReservations: {

                        $sum: {

                            $cond: [
                                {
                                    $eq: [
                                        "$status",
                                        "Rejected"
                                    ]
                                },
                                1,
                                0
                            ]

                        }

                    }

                }

            },


            // CUSTOMER SEGMENTATION

            {
                $addFields: {

                    segment: {

                        $switch: {

                            branches: [

                                {
                                    case: {
                                        $gte: [
                                            "$totalReservations",
                                            5
                                        ]
                                    },

                                    then: "Frequent"
                                },

                                {
                                    case: {
                                        $gte: [
                                            "$totalReservations",
                                            2
                                        ]
                                    },

                                    then: "Returning"
                                }

                            ],

                            default: "New"

                        }

                    },

                    cancellationRate: {

                        $round: [

                            {

                                $multiply: [

                                    {
                                        $divide: [
                                            "$cancelledReservations",
                                            "$totalReservations"
                                        ]
                                    },

                                    100

                                ]

                            },

                            2

                        ]

                    }

                }

            },


            // FORMAT CUSTOMER DATA

            {
                $project: {

                    _id: 0,

                    email: "$_id",

                    fullName: 1,

                    phone: 1,

                    totalReservations: 1,

                    totalGuests: 1,

                    averagePartySize: {
                        $round: [
                            "$averagePartySize",
                            2
                        ]
                    },

                    confirmedReservations: 1,

                    pendingReservations: 1,

                    cancelledReservations: 1,

                    rejectedReservations: 1,

                    cancellationRate: 1,

                    firstBooking: 1,

                    latestBooking: 1,

                    segment: 1

                }

            },


            // MOST RECENT CUSTOMERS FIRST

            {
                $sort: {
                    latestBooking: -1
                }
            }

        ]);


        // ==================================
        // CUSTOMER STATISTICS
        // ==================================

        const totalCustomers = customers.length;

        const newCustomers = customers.filter(

            customer => customer.segment === "New"

        ).length;


        const returningCustomers = customers.filter(

            customer => customer.totalReservations >= 2

        ).length;


        const frequentCustomers = customers.filter(

            customer => customer.segment === "Frequent"

        ).length;


        const totalReservations = customers.reduce(

            (sum, customer) =>
                sum + customer.totalReservations,

            0

        );


        const totalGuests = customers.reduce(

            (sum, customer) =>
                sum + customer.totalGuests,

            0

        );


        const returningCustomerRate = totalCustomers

            ? Number(
                (
                    returningCustomers /
                    totalCustomers * 100
                ).toFixed(2)
            )

            : 0;


        const averagePartySize = totalReservations

            ? Number(
                (
                    totalGuests / totalReservations
                ).toFixed(2)
            )

            : 0;


        // ==================================
        // SEND RESPONSE
        // ==================================

        res.status(200).json({

            success: true,

            stats: {

                totalCustomers,

                newCustomers,

                returningCustomers,

                frequentCustomers,

                returningCustomerRate,

                averagePartySize,

                totalReservations,

                totalGuests

            },

            customers

        });

    } catch (error) {

        console.error(
            "Customer directory error:",
            error.message
        );

        res.status(500).json({

            success: false,

            message: "Unable to load customers."

        });

    }

};


// ==========================================
// INDIVIDUAL CUSTOMER PROFILE
// ==========================================

const getCustomerDetails = async (req, res) => {

    try {

        const { email } = req.query;


        // VALIDATE EMAIL

        if (
            typeof email !== "string" ||
            email.length > 100 ||
            !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(
                email.trim()
            )
        ) {

            return res.status(400).json({

                success: false,

                message: "A valid email address is required."

            });

        }


        const normalizedEmail =
            email.trim().toLowerCase();


        // FETCH CUSTOMER RESERVATION HISTORY

        const reservations = await Reservation.find({

            email: normalizedEmail

        })

        .select(
            "fullName email phone guests reservationDate " +
            "reservationTime specialRequests status " +
            "assignedTable createdAt updatedAt"
        )

        .populate(
            "assignedTable",
            "tableNumber capacity section"
        )

        .sort({
            createdAt: -1,
            _id: -1
        })

        .lean();


        if (!reservations.length) {

            return res.status(404).json({

                success: false,

                message: "Customer not found."

            });

        }


        // CUSTOMER PROFILE STATISTICS

        const latest = reservations[0];

        const totalReservations = reservations.length;

        const totalGuests = reservations.reduce(

            (sum, reservation) =>
                sum + reservation.guests,

            0

        );


        const statusCounts = {

            Pending: 0,

            Confirmed: 0,

            Rejected: 0,

            Cancelled: 0

        };


        reservations.forEach(reservation => {

            if (
                Object.hasOwn(
                    statusCounts,
                    reservation.status
                )
            ) {

                statusCounts[reservation.status]++;

            }

        });


        const segment = totalReservations >= 5

            ? "Frequent"

            : totalReservations >= 2

                ? "Returning"

                : "New";


        const cancellationRate = Number(

            (
                statusCounts.Cancelled /
                totalReservations * 100
            ).toFixed(2)

        );


        const averagePartySize = Number(

            (
                totalGuests / totalReservations
            ).toFixed(2)

        );


        res.status(200).json({

            success: true,

            customer: {

                fullName: latest.fullName,

                email: normalizedEmail,

                phone: latest.phone,

                segment,

                totalReservations,

                totalGuests,

                averagePartySize,

                cancellationRate,

                confirmedReservations:
                    statusCounts.Confirmed,

                pendingReservations:
                    statusCounts.Pending,

                rejectedReservations:
                    statusCounts.Rejected,

                cancelledReservations:
                    statusCounts.Cancelled,

                firstBooking:
                    reservations[
                        reservations.length - 1
                    ].createdAt,

                latestBooking:
                    latest.createdAt

            },

            reservations

        });

    } catch (error) {

        console.error(
            "Customer profile error:",
            error.message
        );

        res.status(500).json({

            success: false,

            message: "Unable to load customer details."

        });

    }

};


module.exports = {

    getCustomers,

    getCustomerDetails

};