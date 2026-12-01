import { Category } from "./models/Category.js";
import { OrderStatus, ORDER_STATUSES } from "./models/OrderStatus.js";
import { Product } from "./models/Product.js";
import { Order } from "./models/Order.js";

export async function seedDatabase() {
  await Category.deleteMany({ name: null });
  await Category.syncIndexes();
  await OrderStatus.deleteMany({ name: null });
  await OrderStatus.syncIndexes();

  const categories = ["Elektronika", "Odzież", "Książki", "Meble", "Sport"];
  for (const name of categories) {
    await Category.updateOne(
      { name },
      { $setOnInsert: { name } },
      { upsert: true },
    );
  }

  for (const name of ORDER_STATUSES) {
    await OrderStatus.updateOne(
      { name },
      { $setOnInsert: { name } },
      { upsert: true },
    );
  }

  if ((await Product.countDocuments()) === 0) {
    const elektronika = await Category.findOne({ name: "Elektronika" });
    const ksiazki = await Category.findOne({ name: "Książki" });

    await Product.insertMany([
      {
        name: "Laptop Pro 15",
        description: "Wydajny laptop do pracy",
        price: 4500,
        weight: 1.8,
        category: elektronika._id,
      },
      {
        name: "Słuchawki ANC",
        description: "Bezprzewodowe z redukcją szumów",
        price: 699,
        weight: 0.25,
        category: elektronika._id,
      },
      {
        name: "Czysty Kod",
        description: "Podręcznik programowania",
        price: 89,
        weight: 0.6,
        category: ksiazki._id,
      },
    ]);
  }

  await Order.deleteMany({});
  await Order.syncIndexes();

  if ((await Order.countDocuments()) === 0) {
    const laptop = await Product.findOne({ name: "Laptop Pro 15" });
    const ksiazka = await Product.findOne({ name: "Czysty Kod" });
    const niezatwierdzone = await OrderStatus.findOne({
      name: "NIEZATWIERDZONE",
    });
    const zatwierdzone = await OrderStatus.findOne({ name: "ZATWIERDZONE" });

    await Order.insertMany([
      {
        username: "hubert_zagaj",
        email: "hubert@example.com",
        phone: "500600700",
        products: [
          { product: laptop._id, quantity: 1, unitPrice: laptop.price },
        ],
        status: niezatwierdzone._id,
      },
      {
        username: "kacper_adamczyk",
        email: "kacper@example.com",
        phone: "600700800",
        products: [
          { product: ksiazka._id, quantity: 2, unitPrice: ksiazka.price },
        ],
        status: zatwierdzone._id,
        approvedAt: new Date(),
      },
    ]);
  }
}
