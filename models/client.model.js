import mongoose from "mongoose";

const clientSchema = new mongoose.Schema(
    {
        clientId: {
            type: String,
            unique: true,
            required: true
        },

        clientName: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            trim: true,
            lowercase: true
        },

        phone: {
            type: String,
            trim: true
        },

        address: {
            type: String,
            trim: true
        },

        status: {
            type: String,
            enum: ["active", "inactive"],
            default: "active"
        }
    },
    {
        timestamps: true
    }
);

const Client = mongoose.model("Client", clientSchema);

export default Client;