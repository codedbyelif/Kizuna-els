import { Router } from "express";
import { getLabels, createLabel, addLabel, removeLabel } from "../controllers/labels";

const router = Router();

/**
 * @swagger
 * /api/project-management/get-labels:
 *   get: { summary: List labels, tags: [Project management], responses: { 200: { description: OK } } }
 */
router.get("/project-management/get-labels", getLabels);
router.post("/project-management/create-label", createLabel);
router.post("/project-management/add-label", addLabel);
router.post("/project-management/remove-label", removeLabel);
export default router;
