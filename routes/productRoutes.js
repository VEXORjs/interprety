import { Router } from "express";
import { productController } from "../controllers/productController.js";

const router = Router();

router.get("/", productController.getAll);
router.get("/:id", productController.getById);
router.post("/", productController.create);
router.put("/:id", productController.update);
router.delete("/:id", productController.delete);
router.post("/:id/seo-description", productController.generateSeoDescription);

export default router;