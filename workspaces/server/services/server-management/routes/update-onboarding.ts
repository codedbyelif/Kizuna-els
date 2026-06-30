import { Router } from "express";
import { updateOnboarding } from "../controllers/update-onboarding";

const router = Router();

/**
 * @swagger
 * /api/server-management/update-onboarding:
 *   put:
 *     summary: Update new-server tutorial progress
 *     tags: [Server management]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               step:
 *                 type: string
 *                 description: Key of the tutorial step just completed (optional)
 *                 example: "create_channel"
 *               completed:
 *                 type: boolean
 *                 description: Marks the whole tutorial as finished/dismissed (optional)
 *                 example: true
 *     responses:
 *       200:
 *         description: Onboarding progress updated
 *       400:
 *         description: Bad request
 */

router.put("/server-management/update-onboarding", updateOnboarding);

export default router;
