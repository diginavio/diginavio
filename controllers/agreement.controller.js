import crypto from "node:crypto";
import Agreement from "../models/agreement.model.js";
import PDFDocument from "pdfkit";
import { getGridFSBucket } from "../config/gridfs.js";
import mongoose from "mongoose";
import Client from "../models/client.model.js";

export const createAgreement = async (req, res) => {
    try {
        const {
            clientId,
            agreementType,
            description
        } = req.body;

        // Validate required fields
        if (
            !clientId ||
            !agreementType?.trim() ||
            !description?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Client, agreement type and description are required"
            });
        }

        // Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(clientId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID"
            });
        }

        // Find selected client
        const client = await Client.findById(clientId);

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Selected client not found"
            });
        }

        // Agreement requires client email and phone
        if (!client.email || !client.phone) {
            return res.status(400).json({
                success: false,
                message: "Selected client must have an email and phone number"
            });
        }

        const agreementId =
            "DIG-" +
            new Date().getFullYear() +
            "-" +
            crypto.randomBytes(4).toString("hex").toUpperCase();

        const clientToken = crypto.randomBytes(32).toString("hex");

        const clientTokenHash = crypto
            .createHash("sha256")
            .update(clientToken)
            .digest("hex");

        const agreement = await Agreement.create({
            agreementId,

            // Link Agreement with Client
            client: client._id,

            // Use saved client information
            clientName: client.clientName,
            clientEmail: client.email.toLowerCase().trim(),
            clientPhone: client.phone.trim(),

            agreementType: agreementType.trim(),
            description: description.trim(),

            status: "pending",
            clientTokenHash,
            createdBy: req.admin.id
        });

        return res.status(201).json({
            success: true,
            message: "Agreement created successfully",
            agreement: {
                id: agreement._id,
                agreementId: agreement.agreementId,
                clientId: agreement.client,
                clientName: agreement.clientName,
                clientEmail: agreement.clientEmail,
                agreementType: agreement.agreementType,
                status: agreement.status
            },
            clientAccessToken: clientToken
        });

    } catch (error) {
        console.error("Create Agreement Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create agreement"
        });
    }
};

// ==========================================
// GET ALL AGREEMENTS
// ==========================================

export const getAllAgreements = async (req, res) => {
    try {
        const agreements = await Agreement.find()
            .select(
                "agreementId clientName clientEmail clientPhone agreementType description issueDate status originalPdfId signedPdfId signedAt createdAt updatedAt"
            )
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: agreements.length,
            agreements
        });

    } catch (error) {
        console.error("Get Agreements Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve agreements"
        });
    }
};


// ==========================================
// GENERATE AGREEMENT PDF
// ==========================================

export const generateAgreementPdf = async (req, res) => {
    try {
        const agreement = await Agreement.findById(req.params.id);

        if (!agreement) {
            return res.status(404).json({
                success: false,
                message: "Agreement not found"
            });
        }

        const bucket = getGridFSBucket();

        const pdf = new PDFDocument({
            size: "A4",
            margin: 50
        });

        const uploadStream = bucket.openUploadStream(
            `${agreement.agreementId}.pdf`,
            {
                metadata: {
                    agreementId: agreement.agreementId,
                    clientName: agreement.clientName,
                    documentType: "original"
                }
            }
        );

        uploadStream.on("error", (error) => {
            console.error("PDF Upload Error:", error.message);

            if (!res.headersSent) {
                res.status(500).json({
                    success: false,
                    message: "PDF upload failed"
                });
            }
        });

        pdf.on("error", (error) => {
            console.error("PDF Generation Error:", error.message);
            uploadStream.destroy(error);
        });

        uploadStream.on("finish", async () => {
            try {
                agreement.originalPdfId = uploadStream.id;
                await agreement.save();

                return res.status(200).json({
                    success: true,
                    message: "Agreement PDF generated successfully",
                    fileName: `${agreement.agreementId}.pdf`,
                    agreementId: agreement.agreementId
                });

            } catch (error) {
                console.error("Agreement Update Error:", error.message);

                return res.status(500).json({
                    success: false,
                    message: "PDF created but agreement update failed"
                });
            }
        });

        pdf.pipe(uploadStream);

        pdf.fontSize(22)
            .text("DIGINAVIO", { align: "center" });

        pdf.moveDown();

        pdf.fontSize(18)
            .text("AGREEMENT DOCUMENT", { align: "center" });

        pdf.moveDown(2);

        pdf.fontSize(12);

        pdf.text(`Agreement ID: ${agreement.agreementId}`);
        pdf.moveDown();

        pdf.text(`Client Name: ${agreement.clientName}`);
        pdf.moveDown();

        pdf.text(`Client Email: ${agreement.clientEmail}`);
        pdf.moveDown();

        pdf.text(`Agreement Type: ${agreement.agreementType}`);
        pdf.moveDown();

        pdf.text(
            `Issue Date: ${new Date(agreement.issueDate).toLocaleDateString("en-IN")}`
        );

        pdf.moveDown(2);

        pdf.fontSize(14).text("Agreement Details");
        pdf.moveDown();

        pdf.fontSize(12).text(
            agreement.description || "No additional details provided."
        );

        pdf.moveDown(4);

        pdf.text("Client Signature: __________________________");
        pdf.moveDown(2);

        pdf.text("Authorized Signature: _____________________");

        pdf.end();

    } catch (error) {
        console.error("Generate PDF Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to generate agreement PDF"
        });
    }
};


// ==========================================
// DOWNLOAD AGREEMENT PDF
// ==========================================

export const downloadAgreementPdf = async (req, res) => {
    try {
        const agreement = await Agreement.findById(req.params.id);

        if (!agreement || !agreement.originalPdfId) {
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
            console.error("PDF Download Error:", error.message);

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
        console.error("Download Agreement Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to download agreement PDF"
        });
    }
};