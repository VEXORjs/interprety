import { Router } from "express";
import { orderStatusController } from "../controllers/orderStatusController.js";

const router = Router();
router.get("/", orderStatusController.getAll);
export default router;