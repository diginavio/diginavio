import express from "express";

import {
    createAgreement,
    getAllAgreements,
    generateAgreementPdf,
    downloadAgreementPdf
} from "../controllers/agreement.controller.js";

import {
    protectAdmin
} from "../middleware/auth.middleware.js";

const router = express.Router();

// Create Agreement
router.post(
    "/",
    protectAdmin,
    createAgreement
);

// Get All Agreements
router.get(
    "/",
    protectAdmin,
    getAllAgreements
);

// Generate Agreement PDF
router.post(
    "/:id/generate-pdf",
    protectAdmin,
    generateAgreementPdf
);

// Download Agreement PDF
router.get(
    "/:id/download-pdf",
    protectAdmin,
    downloadAgreementPdf
);

export default router;