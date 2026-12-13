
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

    const PRODUCTION_API_URL =
        "https://sushivibes-backend.onrender.com/api";

    const API_URL = isLocal
        ? LOCAL_API_URL
        : PRODUCTION_API_URL;

    window.SUSHI_CONFIG = Object.freeze({

        API_URL: API_URL.replace(/\/+$/, ""),

        ENVIRONMENT: isLocal
            ? "development"
            : "production",

        IS_LOCAL: isLocal

    });

})();
