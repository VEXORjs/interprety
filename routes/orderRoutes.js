import { Router } from "express";
import { orderController } from "../controllers/orderController.js";

const router = Router();
router.get("/", orderController.getAll);
router.get("/:id", orderController.getById);
router.post("/", orderController.create);
router.patch("/:id/status", orderController.changeOrderStatus);
export default router;