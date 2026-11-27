const agreementForm = document.getElementById("agreementForm");
const createBtn = document.getElementById("createBtn");
const message = document.getElementById("message");

const selectedClient = document.getElementById("selectedClient");
const clientMongoId = document.getElementById("clientMongoId");

const clientNameInput = document.getElementById("clientName");
const clientEmailInput = document.getElementById("clientEmail");
const clientPhoneInput = document.getElementById("clientPhone");

const API_URL = "/api/agreements";
const CLIENT_API_URL = "/api/clients";

const adminToken = sessionStorage.getItem("diginavio_admin_token");

if (!adminToken) {
    window.location.replace("/login.html");
}

// API REQUEST
async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
            "Authorization": `Bearer ${adminToken}`
        }
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("diginavio_admin_token");
        window.location.replace("/login.html");
        throw new Error("Authentication failed. Please login again.");
    }

    if (!response.ok) {
        throw new Error(data.message || "API request failed.");
    }

    return data;
}

// LOAD CLIENTS
async function loadClients() {
    selectedClient.innerHTML = `
        <option value="">Loading clients...</option>
    `;

    try {
        const data = await apiRequest(CLIENT_API_URL);

        const clients = data.clients || [];

        selectedClient.innerHTML = `
            <option value="">Select Existing Client</option>
        `;

        if (!clients.length) {
            selectedClient.innerHTML = `
                <option value="">No clients found</option>
            `;

            selectedClient.disabled = true;

            message.style.color = "#dc2626";
            message.textContent =
                "No clients found. Please add a client first.";

            return;
        }

        clients.forEach(client => {
            const option = document.createElement("option");

            option.value = client._id;
            option.textContent =
                `${client.clientName} (${client.clientId})`;

            option.dataset.name = client.clientName || "";
            option.dataset.email = client.email || "";
            option.dataset.phone = client.phone || "";
            option.dataset.status = client.status || "";

            selectedClient.appendChild(option);
        });

        selectedClient.disabled = false;

    } catch (error) {
        console.error("Load Clients Error:", error);

        selectedClient.innerHTML = `
            <option value="">Unable to load clients</option>
        `;

        selectedClient.disabled = true;

        message.style.color = "#dc2626";
        message.textContent = error.message;
    }
}

// CLIENT SELECTION
selectedClient.addEventListener("change", () => {
    const option = selectedClient.selectedOptions[0];

    if (!option || !option.value) {
        clientMongoId.value = "";
        clientNameInput.value = "";
        clientEmailInput.value = "";
        clientPhoneInput.value = "";
        return;
    }

    clientMongoId.value = option.value;

    clientNameInput.value = option.dataset.name || "";
    clientEmailInput.value = option.dataset.email || "";
    clientPhoneInput.value = option.dataset.phone || "";

    message.textContent = "";
});

// DISPLAY PRIVATE CLIENT LINK
function showClientAccessLink(token) {
    if (!/^[a-f0-9]{64}$/i.test(token)) {
        message.style.color = "#dc2626";
        message.textContent =
            "Agreement created, but the private access token was not received.";
        return;
    }

    const clientUrl = new URL(
        "/client-agreement.html",
        window.location.origin
    );

    clientUrl.hash = token;

    const accessSection = document.createElement("div");

    accessSection.style.cssText = `
        margin-top: 20px;
        padding: 20px;
        background: #f0fdf4;
        border: 1px solid #bbf7d0;
        border-radius: 10px;
    `;

    const heading = document.createElement("h3");
    heading.textContent = "Client Private Access Link";
    heading.style.marginBottom = "10px";

    const warning = document.createElement("p");
    warning.textContent =
        "Share this private link only with the intended client. Anyone with this link can access the agreement.";

    warning.style.cssText =
        "font-size:13px; line-height:1.6; margin-bottom:12px; color:#475467;";

    const linkInput = document.createElement("input");
    linkInput.type = "text";
    linkInput.readOnly = true;
    linkInput.value = clientUrl.href;

    linkInput.style.cssText = `
        width:100%;
        padding:12px;
        border:1px solid #d0d5dd;
        border-radius:7px;
        margin-bottom:12px;
        font-size:13px;
    `;

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.textContent = "Copy Private Link";

    copyButton.style.cssText = `
        padding:12px 18px;
        background:#172033;
        color:white;
        border:0;
        border-radius:7px;
        cursor:pointer;
        font-weight:600;
    `;

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(clientUrl.href);
            copyButton.textContent = "Link Copied!";
        } catch (error) {
            linkInput.select();

            const copied = document.execCommand("copy");

            copyButton.textContent = copied
                ? "Link Copied!"
                : "Select and copy the link manually.";
        }
    });

    accessSection.append(
        heading,
        warning,
        linkInput,
        copyButton
    );

    message.insertAdjacentElement("afterend", accessSection);
}

// CREATE AGREEMENT
agreementForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const clientId = clientMongoId.value;

    const clientName = clientNameInput.value.trim();
    const clientEmail = clientEmailInput.value.trim();
    const clientPhone = clientPhoneInput.value.trim();

    const agreementType =
        document.getElementById("agreementType").value;

    const description =
        document.getElementById("description").value.trim();

    if (!clientId) {
        message.style.color = "#dc2626";
        message.textContent = "Please select an existing client.";
        return;
    }

    if (
        !clientName ||
        !clientEmail ||
        !clientPhone ||
        !agreementType ||
        !description
    ) {
        message.style.color = "#dc2626";
        message.textContent = "Please complete all fields.";
        return;
    }

    const previousLink = message.nextElementSibling;

    if (
        previousLink &&
        previousLink.querySelector("h3")?.textContent ===
            "Client Private Access Link"
    ) {
        previousLink.remove();
    }

    createBtn.disabled = true;
    createBtn.textContent = "Creating Agreement...";
    message.textContent = "";

    try {
        const data = await apiRequest(API_URL, {
            method: "POST",
            body: JSON.stringify({
                clientId,
                clientName,
                clientEmail,
                clientPhone,
                agreementType,
                description
            })
        });

        message.style.color = "#16a34a";
        message.textContent = "Agreement created successfully!";

        agreementForm.reset();

        clientMongoId.value = "";
        selectedClient.value = "";

        const clientAccessToken =
            data.clientAccessToken ||
            data.accessToken ||
            data.agreement?.clientAccessToken;

        if (clientAccessToken) {
            showClientAccessLink(clientAccessToken);
        } else {
            message.style.color = "#dc2626";
            message.textContent =
                "Agreement created, but no client access token was returned.";
        }

    } catch (error) {
        message.style.color = "#dc2626";
        message.textContent = error.message;

        console.error("Agreement Creation Error:", error);

    } finally {
        createBtn.disabled = false;
        createBtn.textContent = "Create Agreement";
    }
});

// INITIALIZE
loadClients();