const API_URL = "/api/client";

const loadingMessage = document.getElementById("loadingMessage");
const agreementDetails = document.getElementById("agreementDetails");

const agreementId = document.getElementById("agreementId");
const clientName = document.getElementById("clientName");
const agreementType = document.getElementById("agreementType");
const issueDate = document.getElementById("issueDate");
const status = document.getElementById("status");
const description = document.getElementById("description");

const downloadBtn = document.getElementById("downloadBtn");
const uploadBtn = document.getElementById("uploadBtn");
const signedPdf = document.getElementById("signedPdf");
const message = document.getElementById("message");

let clientToken = "";

// Read private token from URL hash
function getClientToken() {
    return window.location.hash.substring(1).trim();
}

// Show message
function showMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#d92d20" : "#039855";
}

// Load agreement details
async function loadAgreement() {
    clientToken = getClientToken();

    if (!/^[a-f0-9]{64}$/i.test(clientToken)) {
        loadingMessage.textContent =
            "Invalid private link. Please contact DIGINAVIO.";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/agreement`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${clientToken}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load agreement");
        }

        const agreement = data.agreement;

        agreementId.textContent = agreement.agreementId || "-";
        clientName.textContent = agreement.clientName || "-";
        agreementType.textContent = agreement.agreementType || "-";

        issueDate.textContent = agreement.issueDate
            ? new Date(agreement.issueDate).toLocaleDateString("en-IN")
            : "-";

        status.textContent = agreement.status || "-";
        description.textContent = agreement.description || "-";

        downloadBtn.disabled = !agreement.pdfAvailable;

        loadingMessage.hidden = true;
        agreementDetails.hidden = false;

        if (!agreement.pdfAvailable) {
            showMessage("Agreement PDF is not available yet.", true);
        }

    } catch (error) {
        loadingMessage.textContent = error.message;
    }
}

// Download original agreement PDF
downloadBtn.addEventListener("click", async () => {
    try {
        downloadBtn.disabled = true;
        showMessage("Preparing your agreement PDF...");

        const response = await fetch(
            `${API_URL}/agreement/download`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${clientToken}`
                }
            }
        );

        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.message || "PDF download failed");
        }

        const blob = await response.blob();

        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = downloadUrl;
        link.download = `${agreementId.textContent}.pdf`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);

        showMessage("Agreement PDF downloaded successfully.");

    } catch (error) {
        showMessage(error.message, true);

    } finally {
        downloadBtn.disabled = false;
    }
});

// Upload signed agreement PDF
uploadBtn.addEventListener("click", async () => {
    try {
        if (!signedPdf.files.length) {
            showMessage("Please select a signed PDF first.", true);
            return;
        }

        const file = signedPdf.files[0];

        if (file.type !== "application/pdf") {
            showMessage("Only PDF files are allowed.", true);
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            showMessage("File size must not exceed 10 MB.", true);
            return;
        }

        const formData = new FormData();
        formData.append("signedPdf", file);

        uploadBtn.disabled = true;
        showMessage("Uploading your signed agreement...");

        const response = await fetch(
            `${API_URL}/agreement/upload`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${clientToken}`
                },
                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Upload failed");
        }

        status.textContent = data.status || "signed";

        signedPdf.value = "";

        showMessage("Signed agreement uploaded successfully.");

        uploadBtn.disabled = true;

    } catch (error) {
        showMessage(error.message, true);
        uploadBtn.disabled = false;
    }
});

// Start client portal
loadAgreement();