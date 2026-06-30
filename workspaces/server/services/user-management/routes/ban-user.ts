import { Router } from "express";
import { banUser } from "../controllers/ban-user";

const router = Router();

/**
 * @swagger
 * /api/user-management/ban-user:
 *   post:
 *     summary: Ban a user from the server
 *     tags: [User management]
 *     parameters:
 *       - in: query
 *         name: user_id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: banned_by
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: reason
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: expires_at
 *         required: false
 *         schema: { type: string }
 *     responses:
 *       201: { description: User banned successfully }
 *       400: { description: Missing parameters }
 *       409: { description: User already banned }
 */
router.post("/user-management/ban-user", banUser);

export default router;
