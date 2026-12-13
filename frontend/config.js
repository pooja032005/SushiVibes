// ==========================================
// SUSHIVIBES CENTRAL API CONFIGURATION
// ==========================================

(function () {

    "use strict";

    const localHosts = [
        "localhost",
        "127.0.0.1",
        "[::1]"
    ];

    const isLocal = localHosts.includes(
        window.location.hostname
    );

    const LOCAL_API_URL =
        "http://localhost:5000/api";

    // Configure this during Phase 12 deployment.
    const PRODUCTION_API_URL = "";

    const API_URL = isLocal
        ? LOCAL_API_URL
        : PRODUCTION_API_URL;

    if (!API_URL) {

        throw new Error(
            "Production API URL has not been configured."
        );

    }

    window.SUSHI_CONFIG = Object.freeze({

        API_URL: API_URL.replace(/\/+$/, ""),

        ENVIRONMENT: isLocal
            ? "development"
            : "production",

        IS_LOCAL: isLocal

    });

})();