import crypto from "node:crypto";
import Agreement from "../models/agreement.model.js";
import { getGridFSBucket } from "../config/gridfs.js";

// ==========================================
// VERIFY CLIENT TOKEN
// ==========================================

const findClientAgreement = async (req) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return null;
    }

    const token = authHeader.split(" ")[1];

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
        return null;
    }

    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    const agreement = await Agreement.findOne({
        clientTokenHash: tokenHash
    }).select("+clientTokenHash");

    return agreement;
};


// ==========================================
// GET CLIENT AGREEMENT
// ==========================================

export const getClientAgreement = async (req, res) => {
    try {
        const agreement = await findClientAgreement(req);

        if (!agreement) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired client token"
            });
        }

        return res.status(200).json({
            success: true,
            agreement: {
                agreementId: agreement.agreementId,
                clientName: agreement.clientName,
                clientEmail: agreement.clientEmail,
                clientPhone: agreement.clientPhone,
                agreementType: agreement.agreementType,
                description: agreement.description,
                issueDate: agreement.issueDate,
                status: agreement.status,
                originalPdfAvailable: !!agreement.originalPdfId,
                signedPdfAvailable: !!agreement.signedPdfId,
                signedAt: agreement.signedAt
            }
        });

    } catch (error) {
        console.error("Get Client Agreement Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve agreement"
        });
    }
};


// ==========================================
// DOWNLOAD CLIENT AGREEMENT PDF
// ==========================================

export const downloadClientAgreementPdf = async (req, res) => {
    try {
        const agreement = await findClientAgreement(req);

        if (!agreement) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired client token"
            });
        }

        if (!agreement.originalPdfId) {
            return res.status(404).json({
                success: false,
                message: "Agreement PDF not found"
            });
        }

        const bucket = getGridFSBucket();

        const downloadStream = bucket.openDownloadStream(
            agreement.originalPdfId
        );

        res.setHeader("Content-Type", "application/pdf");

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${agreement.agreementId}.pdf"`
        );

        downloadStream.on("error", (error) => {
            console.error("Client PDF Download Error:", error);

            if (!res.headersSent) {
                return res.status(404).json({
                    success: false,
                    message: "PDF file not found"
                });
            }

            res.destroy(error);
        });

        downloadStream.pipe(res);

    } catch (error) {
        console.error("Download Client PDF Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to download agreement PDF"
        });
    }
};


// ==========================================
// UPLOAD SIGNED AGREEMENT
// ==========================================

export const uploadSignedAgreement = async (req, res) => {
    let uploadStream;

    try {
        const agreement = await findClientAgreement(req);

        if (!agreement) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired client token"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Signed PDF file is required"
            });
        }

        if (agreement.status === "signed") {
            return res.status(409).json({
                success: false,
                message: "Agreement has already been signed"
            });
        }

        if (!agreement.originalPdfId) {
            return res.status(400).json({
                success: false,
                message: "Original agreement PDF is not available"
            });
        }

        // Check actual PDF file signature
        const pdfSignature = req.file.buffer
            .subarray(0, 5)
            .toString();

        if (pdfSignature !== "%PDF-") {
            return res.status(400).json({
                success: false,
                message: "Invalid PDF file"
            });
        }

        const bucket = getGridFSBucket();

        uploadStream = bucket.openUploadStream(
            `${agreement.agreementId}-signed.pdf`,
            {
                metadata: {
                    agreementId: agreement.agreementId,
                    clientName: agreement.clientName,
                    documentType: "signed"
                }
            }
        );

        uploadStream.end(req.file.buffer);

        await new Promise((resolve, reject) => {
            uploadStream.on("finish", resolve);
            uploadStream.on("error", reject);
        });

        agreement.signedPdfId = uploadStream.id;
        agreement.signedAt = new Date();
        agreement.status = "signed";

        await agreement.save();

        return res.status(200).json({
            success: true,
            message: "Signed agreement uploaded successfully",
            agreementId: agreement.agreementId,
            status: agreement.status,
            signedAt: agreement.signedAt
        });

    } catch (error) {
        console.error("Upload Signed Agreement Error:", error);

        if (uploadStream && !uploadStream.destroyed) {
            uploadStream.destroy();
        }

        return res.status(500).json({
            success: false,
            message: "Failed to upload signed agreement"
        });
    }
};