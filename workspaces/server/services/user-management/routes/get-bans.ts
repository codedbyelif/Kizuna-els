import { Router } from "express";
import { getBans } from "../controllers/get-bans";

const router = Router();

/**
 * @swagger
 * /api/user-management/get-bans:
 *   get:
 *     summary: List all active bans
 *     tags: [User management]
 *     responses:
 *       200: { description: Bans fetched successfully }
 *       400: { description: Error fetching bans }
 */
router.get("/user-management/get-bans", getBans);

export default router;
