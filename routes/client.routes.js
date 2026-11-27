import express from "express";
import uploadSignedPdf from "../middleware/upload.middleware.js";

import {
    uploadSignedAgreement
} from "../controllers/client.controller.js";

import {
    getClientAgreement,
    downloadClientAgreementPdf
} from "../controllers/client.controller.js";

const router = express.Router();

// Get agreement details
router.get(
    "/agreement",
    getClientAgreement
);

// Download original agreement PDF
router.get(
    "/agreement/download",
    downloadClientAgreementPdf
);
// Upload Signed Agreement PDF
router.post(
    "/agreement/upload",
    uploadSignedPdf.single("signedPdf"),
    uploadSignedAgreement
);
export default router;