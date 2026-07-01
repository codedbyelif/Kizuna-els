import { Router } from "express";
import { updateIssue } from "../controllers/update-issue";

const router = Router();

/**
 * @swagger
 * /api/project-management/update-issue:
 *   put:
 *     summary: Update an issue
 *     tags: [Project management]
 *     responses:
 *       200: { description: Issue updated }
 */
router.put("/project-management/update-issue", updateIssue);
export default router;
