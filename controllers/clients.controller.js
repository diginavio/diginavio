import crypto from "node:crypto";
import mongoose from "mongoose";
import Client from "../models/client.model.js";
import Agreement from "../models/agreement.model.js";

// CREATE CLIENT
export const createClient = async (req, res) => {
    try {
        const { clientName, email, phone, address } = req.body;

        if (typeof clientName !== "string" || !clientName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Client name is required"
            });
        }

        const clientId = `DN-CL-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        const client = await Client.create({
            clientId,
            clientName: clientName.trim(),
            email: typeof email === "string" ? email.trim().toLowerCase() : undefined,
            phone: typeof phone === "string" ? phone.trim() : undefined,
            address: typeof address === "string" ? address.trim() : undefined
        });

        return res.status(201).json({
            success: true,
            message: "Client created successfully",
            client
        });

    } catch (error) {
        console.error("Create Client Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create client"
        });
    }
};

// GET ALL CLIENTS + SEARCH
export const getAllClients = async (req, res) => {
    try {
        const search = typeof req.query.search === "string"
            ? req.query.search.trim()
            : "";

        const escapedSearch = search.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );

        const filter = search
            ? {
                $or: [
                    { clientName: { $regex: escapedSearch, $options: "i" } },
                    { email: { $regex: escapedSearch, $options: "i" } },
                    { phone: { $regex: escapedSearch, $options: "i" } },
                    { clientId: { $regex: escapedSearch, $options: "i" } }
                ]
            }
            : {};

        const clients = await Client.find(filter)
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: clients.length,
            clients
        });

    } catch (error) {
        console.error("Get Clients Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve clients"
        });
    }
};

// GET CLIENT AGREEMENT HISTORY
export const getClientAgreements = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID"
            });
        }

        const client = await Client.findById(id);

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found"
            });
        }

        // Find agreements linked to this client.
        // Also include older agreements without a client reference,
        // when their email matches this client's email.
        const conditions = [
            { client: client._id }
        ];

        if (client.email) {
            conditions.push({
                client: { $exists: false },
                clientEmail: client.email.toLowerCase().trim()
            });
        }

        const agreements = await Agreement.find({
            $or: conditions
        })
            .select(
                "agreementId clientName clientEmail agreementType description issueDate status createdAt signedAt"
            )
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            client: {
                id: client._id,
                clientId: client.clientId,
                clientName: client.clientName
            },
            count: agreements.length,
            agreements
        });

    } catch (error) {
        console.error("Get Client Agreements Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve client agreements"
        });
    }
};

// GET SINGLE CLIENT
export const getClientById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID"
            });
        }

        const client = await Client.findById(id);

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found"
            });
        }

        return res.status(200).json({
            success: true,
            client
        });

    } catch (error) {
        console.error("Get Client Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve client"
        });
    }
};

// UPDATE CLIENT
export const updateClient = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID"
            });
        }

        const { clientName, email, phone, address, status } = req.body;
        const updates = {};

        if (clientName !== undefined) {
            if (typeof clientName !== "string" || !clientName.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid client name"
                });
            }
            updates.clientName = clientName.trim();
        }

        if (email !== undefined) {
            if (typeof email !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid email"
                });
            }
            updates.email = email.trim().toLowerCase();
        }

        if (phone !== undefined) {
            if (typeof phone !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid phone"
                });
            }
            updates.phone = phone.trim();
        }

        if (address !== undefined) {
            if (typeof address !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid address"
                });
            }
            updates.address = address.trim();
        }

        if (status !== undefined) {
            if (!["active", "inactive"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status"
                });
            }
            updates.status = status;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No update fields provided"
            });
        }

        const client = await Client.findByIdAndUpdate(
            id,
            updates,
            { new: true, runValidators: true }
        );

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Client updated successfully",
            client
        });

    } catch (error) {
        console.error("Update Client Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update client"
        });
    }
};

// DELETE CLIENT
export const deleteClient = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid client ID"
            });
        }

        const client = await Client.findByIdAndDelete(id);

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Client deleted successfully"
        });

    } catch (error) {
        console.error("Delete Client Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete client"
        });
    }
};