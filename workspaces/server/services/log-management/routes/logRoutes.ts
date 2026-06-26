import express from "express";
import { createLogEntry, fetchLogs } from "../controllers/logController";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Log management
 *   description: Log management service endpoint
 */

/**
 * @swagger
 * /api/log-management/logs:
 *   post:
 *     summary: Create a new log entry
 *     tags: [Log management]
 *     responses:
 *       201:
 *         description: Log created
 *   get:
 *     summary: Fetch logs (paginated)
 *     tags: [Log management]
 *     responses:
 *       200:
 *         description: Successful response
 */
router.post("/log-management/logs", createLogEntry);
router.get("/log-management/logs", fetchLogs);

export default router;
