const API_URL = `${window.SUSHI_CONFIG.API_URL}/admin`;

const loginForm =
    document.getElementById("adminLoginForm");

const usernameInput =
    document.getElementById("username");

const passwordInput =
    document.getElementById("password");

const togglePassword =
    document.getElementById("togglePassword");

const loginButton =
    document.getElementById("loginButton");

const loginMessage =
    document.getElementById("loginMessage");


// PASSWORD VISIBILITY

togglePassword.addEventListener("click", () => {

    const isHidden =
        passwordInput.type === "password";

    passwordInput.type =
        isHidden ? "text" : "password";

    togglePassword.textContent =
        isHidden ? "Hide" : "Show";

    togglePassword.setAttribute(
        "aria-label",
        isHidden ? "Hide password" : "Show password"
    );

    togglePassword.setAttribute(
        "aria-pressed",
        String(isHidden)
    );

});


// DISPLAY MESSAGE

function showMessage(message, type) {

    loginMessage.textContent = message;

    loginMessage.className =
        `login-message ${type}`;

}


// ADMIN LOGIN

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const username =
        usernameInput.value.trim();

    const password =
        passwordInput.value;

    if (!username || !password) {

        showMessage(
            "Please enter your username and password.",
            "error"
        );

        return;

    }

    loginButton.disabled = true;

    loginButton.textContent = "Signing in...";

    loginMessage.className = "login-message";

    loginMessage.textContent = "";


    try {

        const response = await fetch(
            `${API_URL}/login`,
            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    username,
                    password
                })

            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Login failed."
            );

        }

        // Save token for current browser tab

        sessionStorage.setItem(
            "sushiAdminToken",
            result.token
        );

        sessionStorage.setItem(
            "sushiAdmin",
            JSON.stringify(result.admin)
        );

        showMessage(
            "Login successful! Opening dashboard...",
            "success"
        );

        loginButton.textContent = "Access Granted";

        window.location.replace("dashboard.html");

    } catch (error) {

        if (error instanceof TypeError) {

            showMessage(
                "Unable to connect to the server.",
                "error"
            );

        } else {

            showMessage(
                error.message,
                "error"
            );

        }

        loginButton.disabled = false;

        loginButton.textContent = "Sign In →";

    }

});