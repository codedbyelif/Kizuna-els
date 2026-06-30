import { Router } from "express";
import { unbanUser } from "../controllers/unban-user";

const router = Router();

/**
 * @swagger
 * /api/user-management/unban-user:
 *   post:
 *     summary: Lift a user's ban
 *     tags: [User management]
 *     parameters:
 *       - in: query
 *         name: user_id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: modified_by
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: User unbanned successfully }
 *       400: { description: Missing parameters }
 *       404: { description: User is not banned }
 */
router.post("/user-management/unban-user", unbanUser);

export default router;
