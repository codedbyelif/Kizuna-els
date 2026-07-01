import { Router } from "express";
import { createIssue } from "../controllers/create-issue";

const router = Router();

/**
 * @swagger
 * /api/project-management/create-issue:
 *   post:
 *     summary: Create an issue
 *     tags: [Project management]
 *     responses:
 *       201: { description: Issue created }
 *       400: { description: Missing title }
 */
router.post("/project-management/create-issue", createIssue);
export default router;
