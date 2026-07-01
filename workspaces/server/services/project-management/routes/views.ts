import { Router } from "express";
import { getViews, createView, updateView, deleteView } from "../controllers/views";

const router = Router();

/**
 * @swagger
 * /api/project-management/get-views:
 *   get: { summary: List saved board views, tags: [Project management], responses: { 200: { description: OK } } }
 */
router.get("/project-management/get-views", getViews);
router.post("/project-management/create-view", createView);
router.put("/project-management/update-view", updateView);
router.delete("/project-management/delete-view", deleteView);
export default router;
