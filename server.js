import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import dns from "node:dns";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import authRoutes from "./routes/auth.routes.js";
import agreementRoutes from "./routes/agreement.routes.js";
import clientRoutes from "./routes/client.routes.js";
import clientsRoutes from "./routes/clients.routes.js";
import { initializeGridFS } from "./config/gridfs.js";

// ===================================
// ENVIRONMENT
// ===================================

dotenv.config();

dns.setServers(["8.8.8.8"]);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const FRONTEND_PATH = path.join(__dirname, "frontend");

// ===================================
// MIDDLEWARE
// ===================================

app.use(
    helmet({
        contentSecurityPolicy: false
    })
);

app.use(cors());

app.use(express.json({ limit: "1mb" }));

// Frontend Static Files
app.use(
    express.static(FRONTEND_PATH, {
        index: false
    })
);

// ===================================
// DEBUG API
// ===================================

app.get("/debug-files", (req, res) => {
    const setupPath = path.join(
        FRONTEND_PATH,
        "setup.html"
    );

    res.json({
        success: true,
        serverDirectory: __dirname,
        frontendDirectory: FRONTEND_PATH,
        frontendDirectoryExists: fs.existsSync(FRONTEND_PATH),
        setupFileExists: fs.existsSync(setupPath),
        files: fs.existsSync(FRONTEND_PATH)
            ? fs.readdirSync(FRONTEND_PATH)
            : []
    });
});

// ===================================
// API ROUTES
// ===================================

app.use("/api/auth", authRoutes);

app.use("/api/agreements", agreementRoutes);

// Existing Client Agreement Portal
app.use("/api/client", clientRoutes);

// Clients Management API
app.use("/api/clients", clientsRoutes);

// ===================================
// HOME ROUTE
// ===================================

app.get("/", (req, res) => {
    res.redirect("/login.html");
});

// ===================================
// HEALTH API
// ===================================

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        project: "DIGINAVIO",
        server: "Online",
        database:
            mongoose.connection.readyState === 1
                ? "Connected"
                : "Disconnected"
    });
});

// ===================================
// 404 HANDLER
// ===================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
        requestedUrl: req.originalUrl
    });
});

// ===================================
// ERROR HANDLER
// ===================================

app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            success: false,
            message:
                err.code === "LIMIT_FILE_SIZE"
                    ? "File size must not exceed 10 MB"
                    : "File upload error"
        });
    }

    return res.status(400).json({
        success: false,
        message: err.message || "Request failed"
    });
});

// ===================================
// SERVER START
// ===================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI is missing in .env");
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing in .env");
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB Atlas Connected Successfully");

        initializeGridFS();

        app.listen(PORT, () => {
            console.log(`DIGINAVIO Server running on port ${PORT}`);
            console.log(`Frontend directory: ${FRONTEND_PATH}`);
        });

    } catch (error) {
        console.error("Server Startup Error:", error.message);
        process.exit(1);
    }
};

startServer();