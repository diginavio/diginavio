import mongoose from "mongoose";

const agreementSchema = new mongoose.Schema(
    {
        agreementId: {
            type: String,
            required: true,
            unique: true
        },

        client: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Client",
            index: true
        },

        clientName: {
            type: String,
            required: true,
            trim: true
        },

        clientEmail: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },

        clientPhone: {
            type: String,
            trim: true
        },

        agreementType: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            trim: true
        },

        issueDate: {
            type: Date,
            default: Date.now
        },

        status: {
            type: String,
            enum: [
                "draft",
                "pending",
                "signed",
                "expired"
            ],
            default: "draft"
        },

        clientTokenHash: {
            type: String,
            select: false
        },

        originalPdfId: {
            type: mongoose.Schema.Types.ObjectId
        },

        signedPdfId: {
            type: mongoose.Schema.Types.ObjectId
        },

        signedAt: {
            type: Date
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Admin",
            required: true
        }
    },
    {
        timestamps: true
    }
);

const Agreement = mongoose.model(
    "Agreement",
    agreementSchema
);

export default Agreement;