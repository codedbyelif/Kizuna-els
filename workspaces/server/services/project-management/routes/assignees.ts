import { Router } from "express";
import { assignUser, unassignUser } from "../controllers/assignees";

const router = Router();

/**
 * @swagger
 * /api/project-management/assign-user:
 *   post: { summary: Assign a user to an issue, tags: [Project management], responses: { 200: { description: Assigned } } }
 */
router.post("/project-management/assign-user", assignUser);

/**
 * @swagger
 * /api/project-management/unassign-user:
 *   post: { summary: Remove a user from an issue, tags: [Project management], responses: { 200: { description: Unassigned } } }
 */
router.post("/project-management/unassign-user", unassignUser);
export default router;
