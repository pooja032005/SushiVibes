// ==========================================
// 404 NOT FOUND HANDLER
// ==========================================

const notFound = (req, res) => {

    return res.status(404).json({

        success: false,

        message: "Requested endpoint was not found."

    });

};


// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

const errorHandler = (error, req, res, next) => {

    if (res.headersSent) {

        return next(error);

    }

    let statusCode = 500;

    let message =
        "An unexpected server error occurred. Please try again later.";


    // CORS error

    if (error.code === "CORS_DENIED") {

        statusCode = 403;

        message = "Origin is not allowed by CORS.";

    }


    // Invalid JSON request

    else if (error.type === "entity.parse.failed") {

        statusCode = 400;

        message = "Invalid JSON request body.";

    }


    // Request body exceeds allowed size

    else if (error.type === "entity.too.large") {

        statusCode = 413;

        message = "Request body is too large.";

    }


    // MongoDB validation error

    else if (error.name === "ValidationError") {

        statusCode = 400;

        message = "The submitted data is invalid.";

    }


    // Invalid MongoDB object ID

    else if (error.name === "CastError") {

        statusCode = 400;

        message = "Invalid resource identifier.";

    }


    // Duplicate database record

    else if (error.code === 11000) {

        statusCode = 409;

        message = "The requested operation conflicts with an existing record.";

    }


    // Expired authentication token

    else if (error.name === "TokenExpiredError") {

        statusCode = 401;

        message = "Your session has expired. Please login again.";

    }


    // Invalid authentication token

    else if (
        error.name === "JsonWebTokenError" ||
        error.name === "NotBeforeError"
    ) {

        statusCode = 401;

        message = "Invalid authentication token.";

    }


    // Other recognized HTTP errors

    else {

        const httpStatus =
            error.statusCode || error.status;

        const safeMessages = {

            400: "Invalid request.",

            401: "Authentication required.",

            403: "Access forbidden.",

            404: "Requested resource was not found.",

            405: "Request method is not allowed.",

            409: "Resource conflict.",

            413: "Request body is too large.",

            415: "Unsupported request content type.",

            422: "Unable to process the submitted data.",

            429: "Too many requests. Please try again later.",

            503: "Service temporarily unavailable."

        };

        if (
            Number.isInteger(httpStatus) &&
            Object.hasOwn(safeMessages, httpStatus)
        ) {

            statusCode = httpStatus;

            message = safeMessages[httpStatus];

        }

    }


    // Safe server-side error logging

    if (statusCode >= 500) {

        console.error("[SUSHIVIBES SERVER ERROR]", {

            timestamp: new Date().toISOString(),

            method: req.method,

            status: statusCode

        });

    }


    // Return consistent JSON response

    return res.status(statusCode).json({

        success: false,

        message

    });

};


// ==========================================
// EXPORT MIDDLEWARE
// ==========================================

module.exports = {

    notFound,

    errorHandler

};