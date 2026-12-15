import { fileURLToPath } from "node:url";
import path from "node:path";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { Category } from "../models/Category.js";
import { OrderStatus } from "../models/OrderStatus.js";
import bcrypt from "bcrypt";
import { User } from "../models/User.js";

const INITIAL_DATA = [
  {
    model: Category,
    values: ["Elektronika", "Książki", "Odzież", "Dom i ogród"],
  },
  {
    model: OrderStatus,
    values: ["Niezatwierdzone", "Zatwierdzone", "Zrealizowane", "Anulowane"],
  },
];

export async function seedDatabase() {
  for (const { model, values } of INITIAL_DATA) {
    const operations = values.map((name) => ({
      updateOne: {
        filter: { name },
        update: { $setOnInsert: { name } },
        upsert: true,
      },
    }));

    await model.bulkWrite(operations);
  }

  const hashedPassword = await bcrypt.hash("haslo", 8);
  const testUsers = [
    {
      login: "klient1",
      password: hashedPassword,
      role: "KLIENT",
    },
    {
      login: "pracownik1",
      password: hashedPassword,
      role: "PRACOWNIK",
    },
    {
      login: "klient2",
      password: hashedPassword,
      role: "KLIENT",
    },
  ];

  const userOperations = testUsers.map((user) => ({
    updateOne: {
      filter: { login: user.login },
      update: { $setOnInsert: user },
      upsert: true,
    },
  }));

  await User.bulkWrite(userOperations);
  
  console.log("Słowniki (kategorie i statusy) zostały zaktualizowane.");
}

const isDirectRun =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isDirectRun) {
  dotenv.config();

  (async () => {
    if (!process.env.MONGO_URI) {
      throw new Error("Brak zmiennej środowiskowej MONGO_URI w pliku .env.");
    }

    await mongoose.connect(process.env.MONGO_URI);
    try {
      await seedDatabase();
    } finally {
      await mongoose.disconnect();
    }
  })().catch((err) => {
    console.error("Błąd podczas inicjalizacji bazy danych:", err.message);
    process.exit(1);
  });
}
