import express from "express";
import cors from "cors";
import { StatusCodes } from "http-status-codes";
import productRoutes from "./routes/productRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import orderStatusRoutes from "./routes/orderStatusRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import { sendProblem, handleError } from "./utils/problemDetails.js";

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  })
);

app.use(express.json());

app.use("/", authRoutes);
app.use("/products", productRoutes);
app.use("/categories", categoryRoutes);
app.use("/orders", orderRoutes);
app.use("/orders-statuses", orderStatusRoutes);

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

  return handleError(res, err);
});

export default app;