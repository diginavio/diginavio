import express from "express";

import {
    adminLogin,
    createAdmin
} from "../controllers/auth.controller.js";

const router = express.Router();

// First Admin Creation
router.post("/setup", createAdmin);

// Admin Login
router.post("/login", adminLogin);

export default router;