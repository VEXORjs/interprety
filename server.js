import dotenv from "dotenv";
import mongoose from "mongoose";
import app from "./app.js";
import { seedDatabase } from "./scripts/seed.js";

dotenv.config();

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await seedDatabase();
    const port = process.env.PORT || 3000;
    app.listen(port, () => {
      console.log(`Serwer działa poprawnie na porcie ${port}`);
    });
  } catch (err) {
    console.error("Błąd uruchamiania serwera:", err.message);
    process.exit(1);
  }
}

startServer();