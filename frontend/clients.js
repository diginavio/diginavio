const API_URL = "/api/clients";

// DOM ELEMENTS
const clientsTableBody = document.getElementById("clientsTableBody");
const searchInput = document.getElementById("searchClients");

const clientModal = document.getElementById("clientModal");
const clientForm = document.getElementById("clientForm");

const addClientBtn = document.getElementById("addClientBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");

const clientMongoId = document.getElementById("clientMongoId");
const clientNameInput = document.getElementById("clientName");
const clientEmailInput = document.getElementById("clientEmail");
const clientPhoneInput = document.getElementById("clientPhone");
const clientAddressInput = document.getElementById("clientAddress");
const clientStatusInput = document.getElementById("clientStatus");

let clients = [];
let searchTimeout;

function getAdminToken() {
    return (
        sessionStorage.getItem("diginavio_admin_token") ||
        localStorage.getItem("diginavio_admin_token") ||
        localStorage.getItem("adminToken") ||
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken")
    );
}

// API REQUEST
async function apiRequest(url, options = {}) {
    const token = getAdminToken();

    if (!token) {
        throw new Error(
            "Admin authentication token not found. Please login again."
        );
    }

    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
            "Authorization": `Bearer ${token}`
        }
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {
        throw new Error(
            "Authentication failed. Please login again."
        );
    }

    if (!response.ok) {
        throw new Error(data.message || "API request failed");
    }

    return data;
}

// LOAD CLIENTS
async function loadClients(search = "") {
    try {
        clientsTableBody.innerHTML = `
            <tr>
                <td colspan="6">Loading clients...</td>
            </tr>
        `;

        const url = search
            ? `${API_URL}?search=${encodeURIComponent(search)}`
            : API_URL;

        const data = await apiRequest(url);

        clients = data.clients || [];

        renderClients(clients);
        updateStatistics(clients);

    } catch (error) {
        console.error("Load Clients Error:", error);

        clientsTableBody.innerHTML = `
            <tr>
                <td colspan="6">${escapeHTML(error.message)}</td>
            </tr>
        `;
    }
}

// RENDER CLIENTS
function renderClients(clientList) {
    if (!clientList.length) {
        clientsTableBody.innerHTML = `
            <tr>
                <td colspan="6">No clients found.</td>
            </tr>
        `;
        return;
    }

    clientsTableBody.innerHTML = clientList.map(client => `
        <tr>
            <td>${escapeHTML(client.clientId)}</td>
            <td>${escapeHTML(client.clientName)}</td>
            <td>${escapeHTML(client.email || "-")}</td>
            <td>${escapeHTML(client.phone || "-")}</td>
            <td>
                <span class="status-${escapeHTML(client.status)}">
                    ${escapeHTML(client.status)}
                </span>
            </td>
            <td>
                <button
                    class="action-btn"
                    data-action="view"
                    data-id="${escapeHTML(client._id)}">
                    View
                </button>

                <button
                    class="action-btn edit-btn"
                    data-action="edit"
                    data-id="${escapeHTML(client._id)}">
                    Edit
                </button>

                <button
                    class="action-btn delete-btn"
                    data-action="delete"
                    data-id="${escapeHTML(client._id)}">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}

// UPDATE STATISTICS
function updateStatistics(clientList) {
    document.getElementById("totalClients").textContent =
        clientList.length;

    document.getElementById("activeClients").textContent =
        clientList.filter(client => client.status === "active").length;

    document.getElementById("inactiveClients").textContent =
        clientList.filter(client => client.status === "inactive").length;
}

// OPEN ADD MODAL
function openAddModal() {
    clientForm.reset();

    clientMongoId.value = "";
    document.getElementById("modalTitle").textContent = "Add New Client";

    clientStatusInput.value = "active";
    clientModal.hidden = false;
}

// CLOSE MODAL
function closeModal() {
    clientModal.hidden = true;
}

addClientBtn.addEventListener("click", openAddModal);
closeModalBtn.addEventListener("click", closeModal);
cancelModalBtn.addEventListener("click", closeModal);

// SAVE CLIENT
clientForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = clientMongoId.value;

    const clientData = {
        clientName: clientNameInput.value.trim(),
        email: clientEmailInput.value.trim(),
        phone: clientPhoneInput.value.trim(),
        address: clientAddressInput.value.trim(),
        status: clientStatusInput.value
    };

    if (!clientData.clientName) {
        alert("Client name is required");
        return;
    }

    const saveButton = document.getElementById("saveClientBtn");

    try {
        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        if (id) {
            await apiRequest(`${API_URL}/${encodeURIComponent(id)}`, {
                method: "PUT",
                body: JSON.stringify(clientData)
            });

            alert("Client updated successfully!");

        } else {
            await apiRequest(API_URL, {
                method: "POST",
                body: JSON.stringify(clientData)
            });

            alert("Client created successfully!");
        }

        closeModal();
        await loadClients(searchInput.value.trim());

    } catch (error) {
        console.error("Save Client Error:", error);
        alert(error.message);

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save Client";
    }
});

// VIEW / EDIT / DELETE ACTIONS
clientsTableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "view") {
        await viewClient(id);
    }

    if (action === "edit") {
        await editClient(id);
    }

    if (action === "delete") {
        await deleteClient(id);
    }
});
async function viewClient(id) {
    try {
        const data = await apiRequest(
            `${API_URL}/${encodeURIComponent(id)}`
        );

        const client = data.client;

        document.getElementById("detailClientId").textContent =
            client.clientId || "-";

        document.getElementById("detailClientName").textContent =
            client.clientName || "-";

        document.getElementById("detailClientEmail").textContent =
            client.email || "-";

        document.getElementById("detailClientPhone").textContent =
            client.phone || "-";

        document.getElementById("detailClientAddress").textContent =
            client.address || "-";

        document.getElementById("detailClientStatus").textContent =
            client.status || "-";

        document.getElementById("detailClientCreated").textContent =
            client.createdAt
                ? new Date(client.createdAt).toLocaleString()
                : "-";

        // Show modal
        document.getElementById("clientDetailsModal").hidden = false;

        // Load Agreement History
        await loadClientAgreementHistory(id);

    } catch (error) {
        console.error("View Client Error:", error);
        alert(error.message);
    }
}


// LOAD CLIENT AGREEMENT HISTORY
async function loadClientAgreementHistory(clientId) {
    const historyContainer = document.getElementById(
        "clientAgreementHistory"
    );

    historyContainer.innerHTML =
        '<p class="history-loading">Loading agreements...</p>';

    try {
        const data = await apiRequest(
            `${API_URL}/${encodeURIComponent(clientId)}/agreements`
        );

        if (!data.agreements || data.agreements.length === 0) {
            historyContainer.innerHTML =
                '<p class="history-empty">No agreements found for this client.</p>';
            return;
        }

        historyContainer.innerHTML = "";

        data.agreements.forEach((agreement) => {
            const card = document.createElement("div");
            card.className = "agreement-history-card";

            const heading = document.createElement("h4");
            heading.textContent = agreement.agreementId || "Agreement";

            const type = document.createElement("p");
            type.textContent = `Type: ${agreement.agreementType || "-"}`;

            const status = document.createElement("p");
            status.textContent = `Status: ${agreement.status || "-"}`;

            const date = document.createElement("p");
            date.textContent = `Created: ${
                agreement.createdAt
                    ? new Date(agreement.createdAt).toLocaleDateString()
                    : "-"
            }`;

            card.append(heading, type, status, date);
            historyContainer.appendChild(card);
        });

    } catch (error) {
        console.error("Agreement History Error:", error);

        historyContainer.innerHTML =
            '<p class="history-error">Unable to load agreement history.</p>';
    }
}
// CLOSE CLIENT DETAILS MODAL
function closeClientDetailsModal() {
    document.getElementById("clientDetailsModal").hidden = true;
}

document.getElementById("closeDetailsModalBtn")
    .addEventListener("click", closeClientDetailsModal);

document.getElementById("closeDetailsBtn")
    .addEventListener("click", closeClientDetailsModal);
// EDIT CLIENT
async function editClient(id) {
    try {
        const data = await apiRequest(
            `${API_URL}/${encodeURIComponent(id)}`
        );

        const client = data.client;

        clientMongoId.value = client._id;
        clientNameInput.value = client.clientName;
        clientEmailInput.value = client.email || "";
        clientPhoneInput.value = client.phone || "";
        clientAddressInput.value = client.address || "";
        clientStatusInput.value = client.status;

        document.getElementById("modalTitle").textContent = "Edit Client";

        clientModal.hidden = false;

    } catch (error) {
        console.error("Edit Client Error:", error);
        alert(error.message);
    }
}

// DELETE CLIENT
async function deleteClient(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this client?"
    );

    if (!confirmed) return;

    try {
        await apiRequest(`${API_URL}/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });

        alert("Client deleted successfully!");

        await loadClients(searchInput.value.trim());

    } catch (error) {
        console.error("Delete Client Error:", error);
        alert(error.message);
    }
}

// SEARCH CLIENTS
searchInput.addEventListener("input", () => {
    clearTimeout(searchTimeout);

    searchTimeout = setTimeout(() => {
        loadClients(searchInput.value.trim());
    }, 300);
});

// ESCAPE HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// INITIAL LOAD
loadClients();