import { Router } from "express";
import { getIssues } from "../controllers/get-issues";

const router = Router();

/**
 * @swagger
 * /api/project-management/get-issues:
 *   get:
 *     summary: List all issues with assignees and labels
 *     tags: [Project management]
 *     responses:
 *       200: { description: Issues fetched }
 */
router.get("/project-management/get-issues", getIssues);
export default router;
