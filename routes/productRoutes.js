import { Router } from "express";
import { productController } from "../controllers/productController.js";
import { authenticate, authorize } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", productController.getAll);
router.get("/:id", productController.getById);

router.post("/", authenticate, authorize("PRACOWNIK"), productController.create);
router.put("/:id", authenticate, authorize("PRACOWNIK"), productController.update);
router.delete("/:id", authenticate, authorize("PRACOWNIK"), productController.delete);
router.post(
  "/:id/seo-description",
  authenticate,
  authorize("PRACOWNIK"),
  productController.generateSeoDescription
);

export default router;