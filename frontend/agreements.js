const agreementsTable = document.getElementById("agreementsTable");
const message = document.getElementById("message");

const API_URL = "/api/agreements";

const adminToken = sessionStorage.getItem("diginavio_admin_token");

if (!adminToken) {
    window.location.replace("/login.html");
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

function formatDate(date) {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function displayAgreements(agreements) {
    agreementsTable.innerHTML = "";

    if (!agreements || agreements.length === 0) {
        agreementsTable.innerHTML = `
            <tr>
                <td colspan="7" class="loading">
                    No agreements found.
                </td>
            </tr>
        `;
        return;
    }

    agreements.forEach((agreement) => {
        const row = document.createElement("tr");

        const status = String(agreement.status || "pending").toLowerCase();

        const allowedStatuses = ["pending", "draft", "signed", "expired"];
        const safeStatus = allowedStatuses.includes(status) ? status : "pending";

        const id = escapeHTML(agreement._id || "");
        const hasPdf = Boolean(agreement.originalPdfId);

        row.innerHTML = `
            <td>${escapeHTML(agreement.agreementId || "N/A")}</td>
            <td>${escapeHTML(agreement.clientName || "N/A")}</td>
            <td>${escapeHTML(agreement.clientEmail || "N/A")}</td>
            <td>${escapeHTML(agreement.agreementType || "N/A")}</td>
            <td>${formatDate(agreement.createdAt || agreement.issueDate)}</td>
            <td>
                <span class="status status-${safeStatus}">
                    ${safeStatus}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button
                        class="view-button"
                        data-action="generate"
                        data-id="${id}"
                        ${hasPdf ? "disabled" : ""}
                    >
                        ${hasPdf ? "PDF Generated" : "Generate PDF"}
                    </button>

                    <button
                        class="view-button"
                        data-action="download"
                        data-id="${id}"
                        ${hasPdf ? "" : "disabled"}
                    >
                        Download
                    </button>
                </div>
            </td>
        `;

        agreementsTable.appendChild(row);
    });
}

// Load Agreements
async function loadAgreements() {
    try {
        agreementsTable.innerHTML = `
            <tr>
                <td colspan="7" class="loading">
                    Loading agreements...
                </td>
            </tr>
        `;

        const response = await fetch(API_URL, {
            headers: {
                Authorization: `Bearer ${adminToken}`
            }
        });

        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
            sessionStorage.removeItem("diginavio_admin_token");
            sessionStorage.removeItem("diginavio_admin");
            window.location.replace("/login.html");
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Unable to load agreements.");
        }

        const agreements = Array.isArray(data)
            ? data
            : data.agreements || data.data || [];

        displayAgreements(agreements);

    } catch (error) {
        console.error("Agreements Loading Error:", error);

        agreementsTable.innerHTML = `
            <tr>
                <td colspan="7" class="loading">
                    Failed to load agreements.
                </td>
            </tr>
        `;

        message.style.color = "#dc2626";
        message.textContent = error.message;
    }
}

// Generate PDF and Download PDF Actions
agreementsTable.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const agreementId = button.dataset.id;
    const action = button.dataset.action;

    if (!agreementId) return;

    button.disabled = true;
    message.textContent = "";

    try {
        if (action === "generate") {
            button.textContent = "Generating...";

            const response = await fetch(
                `${API_URL}/${encodeURIComponent(agreementId)}/generate-pdf`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${adminToken}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "PDF generation failed.");
            }

            message.style.color = "#16a34a";
            message.textContent = "Agreement PDF generated successfully!";

            await loadAgreements();
        }

        if (action === "download") {
            button.textContent = "Downloading...";

            const response = await fetch(
                `${API_URL}/${encodeURIComponent(agreementId)}/download-pdf`,
                {
                    headers: {
                        Authorization: `Bearer ${adminToken}`
                    }
                }
            );

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.message || "PDF download failed.");
            }

            const blob = await response.blob();

            const downloadUrl = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = downloadUrl;
            link.download = "DIGINAVIO-Agreement.pdf";

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(downloadUrl);

            message.style.color = "#16a34a";
            message.textContent = "Agreement PDF downloaded successfully!";
        }

    } catch (error) {
        console.error("PDF Action Error:", error);

        message.style.color = "#dc2626";
        message.textContent = error.message;

        button.disabled = false;
        button.textContent = action === "generate"
            ? "Generate PDF"
            : "Download";

    }
});

loadAgreements();