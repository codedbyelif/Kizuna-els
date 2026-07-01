import { Router } from "express";
import { deleteIssue } from "../controllers/delete-issue";

const router = Router();

/**
 * @swagger
 * /api/project-management/delete-issue:
 *   delete:
 *     summary: Delete an issue
 *     tags: [Project management]
 *     responses:
 *       200: { description: Issue deleted }
 */
router.delete("/project-management/delete-issue", deleteIssue);
export default router;
