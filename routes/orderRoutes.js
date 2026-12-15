import { Router } from "express";
import { orderController } from "../controllers/orderController.js";
import { authenticate, authorize } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/", authenticate, authorize("KLIENT"), orderController.create);
router.get("/", authenticate, authorize("KLIENT", "PRACOWNIK"), orderController.getAll);
router.get("/:id", authenticate, authorize("KLIENT", "PRACOWNIK"), orderController.getById);
router.patch("/:id/status", authenticate, authorize("PRACOWNIK"), orderController.changeOrderStatus);

export default router;