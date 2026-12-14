import { describe, it, beforeEach, afterEach, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app.js";
import { seedDatabase } from "../scripts/seed.js";
import { Category } from "../models/Category.js";
import { OrderStatus } from "../models/OrderStatus.js";
import { Product } from "../models/Product.js";
import { Order } from "../models/Order.js";

let mongoServer;
let defaultCategory;
let statusesByName;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

beforeEach(async () => {
  await Promise.all([
    Product.deleteMany({}),
    Order.deleteMany({}),
    Category.deleteMany({}),
    OrderStatus.deleteMany({}),
  ]);

  await seedDatabase();

  defaultCategory = await Category.findOne({ name: "Elektronika" });
  const statuses = await OrderStatus.find();
  statusesByName = new Map(statuses.map((s) => [s.name, s]));
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe("E-Commerce API — testy integracyjne HTTP", () => {
  it("1. Poprawnie dodaje nowy produkt", async () => {
    const payload = {
      name: "Klawiatura mechaniczna",
      description: "Przełączniki liniowe, podświetlenie RGB",
      price: 299.99,
      weight: 0.85,
      category: String(defaultCategory._id),
    };

    const res = await request(app).post("/products").send(payload);

    assert.equal(res.status, 201);
    assert.ok(res.body._id);
    assert.equal(res.body.name, payload.name);
    assert.equal(res.body.price, 299.99);
    assert.equal(res.body.weight, 0.85);
  });

  it("2. Odrzuca próbę dodania produktu z niepoprawnymi danymi (422 RFC 9457)", async () => {
    const invalidPayload = {
      name: "   ",
      description: "",
      price: -50,
      weight: 0,
      category: String(defaultCategory._id),
    };

    const res = await request(app).post("/products").send(invalidPayload);

    assert.equal(res.status, 422);
    assert.match(res.headers["content-type"], /application\/problem\+json/);
    assert.equal(res.body.status, 422);
    assert.ok(res.body.errors);
  });

  it("3. Poprawnie tworzy zamówienie z co najmniej dwoma różnymi produktami", async () => {
    const prodA = await Product.create({
      name: "Mysz bezprzewodowa",
      description: "Sensor optyczny 16000 DPI",
      price: 150,
      weight: 0.12,
      category: defaultCategory._id,
    });

    const prodB = await Product.create({
      name: "Podkładka XL",
      description: "Powierzchnia typu speed",
      price: 50,
      weight: 0.4,
      category: defaultCategory._id,
    });

    const orderPayload = {
      username: "Jan Kowalski",
      email: "jan.kowalski@example.com",
      phone: "+48 500 600 700",
      products: [
        { product: String(prodA._id), quantity: 2 },
        { product: String(prodB._id), quantity: 1 },
      ],
    };

    const res = await request(app).post("/orders").send(orderPayload);

    assert.equal(res.status, 201);
    assert.equal(res.body.username, "Jan Kowalski");
    assert.equal(res.body.status.name, "Niezatwierdzone");
    assert.equal(res.body.products.length, 2);
    assert.equal(res.body.totalPrice, 350);
  });

  it("4. Odrzuca próbę utworzenia zamówienia z nieistniejącym produktem", async () => {
    const nonExistentProductId = new mongoose.Types.ObjectId();

    const res = await request(app)
      .post("/orders")
      .send({
        username: "Anna Nowak",
        email: "anna@example.com",
        phone: "600700800",
        products: [{ product: String(nonExistentProductId), quantity: 1 }],
      });

    assert.equal(res.status, 422);
    assert.match(res.headers["content-type"], /application\/problem\+json/);
    assert.equal(res.body.status, 422);
    assert.ok(res.body.errors?.products);
  });

  it("5. Odrzuca niedozwoloną zmianę stanu zamówienia (409 Conflict)", async () => {
    const product = await Product.create({
      name: "Monitor 27 cali",
      description: "Matryca IPS 144Hz",
      price: 1200,
      weight: 5.5,
      category: defaultCategory._id,
    });

    const createRes = await request(app)
      .post("/orders")
      .send({
        username: "Piotr Wiśniewski",
        email: "piotr@example.com",
        phone: "501502503",
        products: [{ product: String(product._id), quantity: 1 }],
      });

    const orderId = createRes.body._id;
    const completedStatus = statusesByName.get("Zrealizowane");

    const patchRes = await request(app)
      .patch(`/orders/${orderId}/status`)
      .send({ statusId: String(completedStatus._id) });

    assert.equal(patchRes.status, 409);
    assert.match(patchRes.headers["content-type"], /application\/problem\+json/);
    assert.equal(patchRes.body.status, 409);
  });

  it("6. Zmiana ceny produktu nie wpływa na wartość istniejącego zamówienia", async () => {
    const product = await Product.create({
      name: "Słuchawki studyjne",
      description: "Zamknięte słuchawki wokółuszne",
      price: 400,
      weight: 0.3,
      category: defaultCategory._id,
    });

    const orderRes = await request(app)
      .post("/orders")
      .send({
        username: "Katarzyna Zielińska",
        email: "kasia@example.com",
        phone: "700800900",
        products: [{ product: String(product._id), quantity: 2 }],
      });

    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.body.totalPrice, 800);
    const orderId = orderRes.body._id;

    const updateRes = await request(app)
      .put(`/products/${product._id}`)
      .send({ price: 650 });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.price, 650);

    const getOrderRes = await request(app).get(`/orders/${orderId}`);

    assert.equal(getOrderRes.status, 200);
    assert.equal(getOrderRes.body.products[0].price, 400);
    assert.equal(getOrderRes.body.totalPrice, 800);
    assert.equal(getOrderRes.body.products[0].product.price, 650);
  });
});

describe("POST /products/:id/seo-description", () => {
  const originalFetch = global.fetch;
  const originalGroqKey = process.env.GROQ_API_KEY;
  const originalDescription = "Klasyczny kubek ceramiczny o pojemności 300 ml.";
  let productId;

  beforeEach(async () => {
    process.env.GROQ_API_KEY = "test-groq-api-key";

    let categoryId;
    const categoryRes = await request(app)
      .post("/categories")
      .send({ name: "Kuchnia SEO" });

    if (categoryRes.status === 201) {
      categoryId = categoryRes.body._id;
    } else {
      const categoriesList = await request(app).get("/categories");
      categoryId = categoriesList.body[0]?._id;
    }

    const productRes = await request(app)
      .post("/products")
      .send({
        name: "Kubek Ceramiczny",
        description: originalDescription,
        price: 39.99,
        weight: 0.35,
        category: categoryId,
      });

    productId = productRes.body._id;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    process.env.GROQ_API_KEY = originalGroqKey;
  });

  it("zwraca 200 OK, oczyszcza HTML z Markdowna oraz XSS i nie nadpisuje opisu w bazie", async () => {
    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: [
                "```html",
                '<h2 onclick="alert(1)">Kubek Ceramiczny</h2>',
                '<div style="color:red"><p>Idealny do <strong>porannej kawy</strong>.</p></div>',
                "<script>window.hacked = true;</script>",
                "```",
              ].join("\n"),
            },
          },
        ],
      }),
    });

    const res = await request(app).post(`/products/${productId}/seo-description`);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(
      res.body.seoDescription,
      "<h2>Kubek Ceramiczny</h2>\n<div><p>Idealny do <strong>porannej kawy</strong>.</p></div>"
    );
    assert.doesNotMatch(res.body.seoDescription, /<script>|onclick|style=|```/);

    // Weryfikacja, że opis w bazie danych pozostał bez zmian
    const productInDb = await request(app).get(`/products/${productId}`);
    assert.strictEqual(productInDb.status, 200);
    assert.strictEqual(productInDb.body.description, originalDescription);
  });

  it("zwraca 502 Bad Gateway, gdy API Groq zwróci błąd serwera", async () => {
    global.fetch = async () => ({
      ok: false,
      status: 503,
    });

    const res = await request(app).post(`/products/${productId}/seo-description`);

    assert.strictEqual(res.status, 502);
    assert.strictEqual(res.body.status, 502);
  });

  it("zwraca 502 Bad Gateway, gdy model zwróci sam tekst bez tagów HTML", async () => {
    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: "To jest zwykły opis tekstowy bez żadnych znaczników HTML.",
            },
          },
        ],
      }),
    });

    const res = await request(app).post(`/products/${productId}/seo-description`);

    assert.strictEqual(res.status, 502);
    assert.strictEqual(res.body.status, 502);
  });

  it("zwraca 404 Not Found dla nieistniejącego produktu", async () => {
    const nonExistentId = "64b1f0c8e4b0a1b2c3d4e5f6";
    const res = await request(app).post(
      `/products/${nonExistentId}/seo-description`
    );

    assert.strictEqual(res.status, 404);
  });

  it("zwraca 400 Bad Request dla niepoprawnego formatu ID", async () => {
    const res = await request(app).post("/products/niepoprawne-id/seo-description");

    assert.strictEqual(res.status, 400);
  });
});