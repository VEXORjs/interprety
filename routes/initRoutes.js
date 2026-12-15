import { Router } from "express";
import multer from "multer";
import { initController } from "../controllers/initController.js";
import { authenticate, authorize } from "../middlewares/authMiddleware.js";

const router = Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
});

router.post(
    "/",
    authenticate,
    authorize("PRACOWNIK"),
    upload.single("file"),
    initController.initialize
);

export default router;