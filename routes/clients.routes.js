import express from "express";

import {
    createClient,
    getAllClients,
    getClientById,
    getClientAgreements,
    updateClient,
    deleteClient
} from "../controllers/clients.controller.js";

import {
    protectAdmin
} from "../middleware/auth.middleware.js";

const router = express.Router();

// Create Client
router.post(
    "/",
    protectAdmin,
    createClient
);

// Get All Clients
router.get(
    "/",
    protectAdmin,
    getAllClients
);

// Get Client Agreement History
router.get(
    "/:id/agreements",
    protectAdmin,
    getClientAgreements
);

// Get Single Client
router.get(
    "/:id",
    protectAdmin,
    getClientById
);

// Update Client
router.put(
    "/:id",
    protectAdmin,
    updateClient
);

// Delete Client
router.delete(
    "/:id",
    protectAdmin,
    deleteClient
);

export default router;