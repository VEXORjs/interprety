import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { seedDatabase } from "./seed.js";
import productRoutes from "./routes/productRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import orderStatusRoutes from "./routes/orderStatusRoutes.js";

dotenv.config();
const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  }),
);

app.use(express.json());

app.use("/products", productRoutes);
app.use("/categories", categoryRoutes);
app.use("/orders", orderRoutes);
app.use("/orders-statuses", orderStatusRoutes);

async function startServer() {
  await mongoose.connect(process.env.MONGO_URI);
  await seedDatabase();
  app.listen(process.env.PORT || 3000, () => {
    console.log("Serwer działa poprawnie na porcie " + (process.env.PORT || 3000));
  });
}

startServer();
