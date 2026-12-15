import { Router } from "express";
import multer from "multer";
import { initController } from "../controllers/initController.js";

const router = Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
});

router.post("/", upload.single("file"), initController.initialize);

export default router;