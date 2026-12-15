import express from "express";
import cors from "cors";
import multer from "multer";
import { StatusCodes } from "http-status-codes";
import productRoutes from "./routes/productRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import orderStatusRoutes from "./routes/orderStatusRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import initRoutes from "./routes/initRoutes.js";
import { sendProblem, handleError } from "./utils/problemDetails.js";

const app = express();

app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    })
);

app.use(express.json());
app.use(
    express.text({
        type: ["text/csv", "application/csv", "text/plain"],
        limit: "5mb",
    })
);

app.use("/", authRoutes);
app.use("/products", productRoutes);
app.use("/categories", categoryRoutes);
app.use("/orders", orderRoutes);
app.use("/orders-statuses", orderStatusRoutes);
app.use("/init", initRoutes);

app.use((req, res) => {
    return sendProblem(
        res,
        StatusCodes.NOT_FOUND,
        "Not Found",
        `Nie znaleziono ścieżki ${req.method} ${req.originalUrl}`
    );
});

app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return sendProblem(
            res,
            StatusCodes.BAD_REQUEST,
            "Bad Request",
            "Nieprawidłowy JSON w treści żądania."
        );
    }

    if (err instanceof multer.MulterError) {
        return sendProblem(
            res,
            StatusCodes.BAD_REQUEST,
            "Bad Request",
            `Błąd przesyłania pliku: ${err.message}`
        );
    }

    return handleError(res, err);
});

export default app;