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
import { Opinion } from "../models/Opinion.js";
import { User } from "../models/User.js";

let mongoServer;
let defaultCategory;
let statusesByName;
let klient1Token;
let klient2Token;
let pracownikToken;

async function loginAs(login, password = "haslo") {
    const res = await request(app).post("/login").send({ login, password });
    assert.equal(res.status, 200);
    return res.body.token;
}

before(async () => {
    process.env.JWT_SECRET =
        process.env.JWT_SECRET || "test-jwt-secret-key-min-32-chars-long";

    try {
        mongoServer = await MongoMemoryServer.create({
            binary: { version: "7.0.14" },
        });
        await mongoose.connect(mongoServer.getUri());
    } catch {
        await mongoose.connect("mongodb://127.0.0.1:27017/sklep_test");
    }
    await Opinion.init();
});

beforeEach(async () => {
    await Promise.all([
        Product.deleteMany({}),
        Order.deleteMany({}),
        Category.deleteMany({}),
        OrderStatus.deleteMany({}),
        Opinion.deleteMany({}),
        User.deleteMany({}),
    ]);

    await seedDatabase();

    defaultCategory = await Category.findOne({ name: "Elektronika" });
    const statuses = await OrderStatus.find();
    statusesByName = new Map(statuses.map((s) => [s.name, s]));

    [klient1Token, klient2Token, pracownikToken] = await Promise.all([
        loginAs("klient1"),
        loginAs("klient2"),
        loginAs("pracownik1"),
    ]);
});

after(async () => {
    await mongoose.disconnect();
    await mongoServer?.stop();
});

describe("E-Commerce API — testy integracyjne HTTP", () => {
    it("1. Poprawnie dodaje nowy produkt (PRACOWNIK)", async () => {
        const payload = {
            name: "Klawiatura mechaniczna",
            description: "Przełączniki liniowe, podświetlenie RGB",
            price: 299.99,
            weight: 0.85,
            category: String(defaultCategory._id),
        };

        const res = await request(app)
            .post("/products")
            .set("Authorization", `Bearer ${pracownikToken}`)
            .send(payload);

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

        const res = await request(app)
            .post("/products")
            .set("Authorization", `Bearer ${pracownikToken}`)
            .send(invalidPayload);

        assert.equal(res.status, 422);
        assert.match(res.headers["content-type"], /application\/problem\+json/);
        assert.equal(res.body.status, 422);
        assert.ok(res.body.errors);
    });

    it("3. Poprawnie tworzy zamówienie z co najmniej dwoma różnymi produktami (KLIENT)", async () => {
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

        const res = await request(app)
            .post("/orders")
            .set("Authorization", `Bearer ${klient1Token}`)
            .send(orderPayload);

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
            .set("Authorization", `Bearer ${klient1Token}`)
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
            .set("Authorization", `Bearer ${klient1Token}`)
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
            .set("Authorization", `Bearer ${pracownikToken}`)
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
            .set("Authorization", `Bearer ${klient1Token}`)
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
            .set("Authorization", `Bearer ${pracownikToken}`)
            .send({ price: 650 });

        assert.equal(updateRes.status, 200);
        assert.equal(updateRes.body.price, 650);

        const getOrderRes = await request(app)
            .get(`/orders/${orderId}`)
            .set("Authorization", `Bearer ${klient1Token}`);

        assert.equal(getOrderRes.status, 200);
        assert.equal(getOrderRes.body.products[0].price, 400);
        assert.equal(getOrderRes.body.totalPrice, 800);
        assert.equal(getOrderRes.body.products[0].product.price, 650);
    });
});

describe("Uwierzytelnianie i autoryzacja JWT (D2)", () => {
    it("odrzuca niepoprawne dane logowania (401 Unauthorized)", async () => {
        const res = await request(app)
            .post("/login")
            .send({ login: "klient1", password: "zle_haslo" });

        assert.equal(res.status, 401);
        assert.match(res.headers["content-type"], /application\/problem\+json/);
    });

    it("pozwala niezalogowanemu użytkownikowi pobierać produkty, kategorie i statusy, ale blokuje chronione endpointy (401)", async () => {
        const [prodRes, catRes, statusRes, ordersRes] = await Promise.all([
            request(app).get("/products"),
            request(app).get("/categories"),
            request(app).get("/orders-statuses"),
            request(app).get("/orders"),
        ]);

        assert.equal(prodRes.status, 200);
        assert.equal(catRes.status, 200);
        assert.equal(statusRes.status, 200);
        assert.equal(ordersRes.status, 401);
    });

    it("blokuje KLIENTA przed dodawaniem produktów (403) i podglądem cudzych zamówień (403)", async () => {
        const forbiddenProdRes = await request(app)
            .post("/products")
            .set("Authorization", `Bearer ${klient1Token}`)
            .send({
                name: "Nielegalny produkt",
                description: "Opis",
                price: 50,
                weight: 0.2,
                category: String(defaultCategory._id),
            });

        assert.equal(forbiddenProdRes.status, 403);

        const prod = await Product.create({
            name: "Dysk SSD",
            description: "1TB NVMe",
            price: 350,
            weight: 0.08,
            category: defaultCategory._id,
        });

        const orderRes = await request(app)
            .post("/orders")
            .set("Authorization", `Bearer ${klient1Token}`)
            .send({
                username: "klient1",
                email: "klient1@example.com",
                phone: "500100200",
                products: [{ product: String(prod._id), quantity: 1 }],
            });

        const orderId = orderRes.body._id;

        // klient2 nie może zobaczyć zamówienia klient1
        const otherClientRes = await request(app)
            .get(`/orders/${orderId}`)
            .set("Authorization", `Bearer ${klient2Token}`);
        assert.equal(otherClientRes.status, 403);

        // pracownik1 ma dostęp do wszystkich zamówień
        const staffRes = await request(app)
            .get(`/orders/${orderId}`)
            .set("Authorization", `Bearer ${pracownikToken}`);
        assert.equal(staffRes.status, 200);
    });
});

describe("POST /products/:id/seo-description (D1)", () => {
    const originalFetch = global.fetch;
    const originalGroqKey = process.env.GROQ_API_KEY;
    const originalDescription = "Klasyczny kubek ceramiczny o pojemności 300 ml.";
    let productId;

    beforeEach(async () => {
        process.env.GROQ_API_KEY = "test-groq-api-key";

        const categoriesList = await request(app).get("/categories");
        const categoryId = categoriesList.body[0]?._id;

        const productRes = await request(app)
            .post("/products")
            .set("Authorization", `Bearer ${pracownikToken}`)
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

        const res = await request(app)
            .post(`/products/${productId}/seo-description`)
            .set("Authorization", `Bearer ${pracownikToken}`);

        assert.strictEqual(res.status, 200);
        assert.strictEqual(
            res.body.seoDescription,
            "<h2>Kubek Ceramiczny</h2>\n<div><p>Idealny do <strong>porannej kawy</strong>.</p></div>"
        );
        assert.doesNotMatch(res.body.seoDescription, /<script>|onclick|style=|```/);

        const productInDb = await request(app).get(`/products/${productId}`);
        assert.strictEqual(productInDb.status, 200);
        assert.strictEqual(productInDb.body.description, originalDescription);
    });

    it("zwraca 502 Bad Gateway, gdy API Groq zwróci błąd serwera", async () => {
        global.fetch = async () => ({
            ok: false,
            status: 503,
        });

        const res = await request(app)
            .post(`/products/${productId}/seo-description`)
            .set("Authorization", `Bearer ${pracownikToken}`);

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

        const res = await request(app)
            .post(`/products/${productId}/seo-description`)
            .set("Authorization", `Bearer ${pracownikToken}`);

        assert.strictEqual(res.status, 502);
        assert.strictEqual(res.body.status, 502);
    });

    it("zwraca 404 Not Found dla nieistniejącego produktu", async () => {
        const nonExistentId = "64b1f0c8e4b0a1b2c3d4e5f6";
        const res = await request(app)
            .post(`/products/${nonExistentId}/seo-description`)
            .set("Authorization", `Bearer ${pracownikToken}`);

        assert.strictEqual(res.status, 404);
    });

    it("zwraca 400 Bad Request dla niepoprawnego formatu ID", async () => {
        const res = await request(app)
            .post("/products/niepoprawne-id/seo-description")
            .set("Authorization", `Bearer ${pracownikToken}`);

        assert.strictEqual(res.status, 400);
    });
});

describe("POST /init (D3)", () => {
    it("odrzuca próbę inicjalizacji przez niezalogowanego użytkownika (401) lub KLIENTA (403)", async () => {
        const unauthRes = await request(app).post("/init").send([]);
        assert.equal(unauthRes.status, 401);

        const clientRes = await request(app)
            .post("/init")
            .set("Authorization", `Bearer ${klient1Token}`)
            .send([]);
        assert.equal(clientRes.status, 403);
    });

    it("inicjalizuje produkty z pliku JSON (multipart/form-data) i zwraca 200 OK", async () => {
        const productsJson = JSON.stringify([
            {
                name: "Laptop biurowy",
                description: "Ekran 15.6 cala, 16GB RAM",
                price: 3200,
                weight: 1.8,
                category: "Elektronika",
            },
            {
                name: "Czysty Kod",
                description: "Podręcznik dobrego oprogramowania",
                price: 89.99,
                weight: 0.65,
                category: "Książki",
            },
        ]);

        const res = await request(app)
            .post("/init")
            .set("Authorization", `Bearer ${pracownikToken}`)
            .attach("file", Buffer.from(productsJson, "utf-8"), {
                filename: "products.json",
                contentType: "application/json",
            });

        assert.equal(res.status, 200);
        assert.equal(res.body.addedCount, 2);

        const allProducts = await Product.find();
        assert.equal(allProducts.length, 2);
    });

    it("inicjalizuje produkty z pliku CSV (multipart/form-data) i zwraca 200 OK", async () => {
        const csvContent = [
            "name,description,price,weight,category",
            '"Koszulka bawełniana","100% bawełna, kolor czarny",59.99,0.2,"Odzież"',
            '"Doniczka ceramiczna","Średnica 20 cm",35,1.1,"Dom i ogród"',
        ].join("\n");

        const res = await request(app)
            .post("/init")
            .set("Authorization", `Bearer ${pracownikToken}`)
            .attach("file", Buffer.from(csvContent, "utf-8"), {
                filename: "products.csv",
                contentType: "text/csv",
            });

        assert.equal(res.status, 200);
        assert.equal(res.body.addedCount, 2);
    });

    it("inicjalizuje produkty przesłane jako surowy text/csv", async () => {
        const csvContent = [
            "name;description;price;weight;category",
            "Słuchawki dokanałowe;Przewodowe z mikrofonem;79.50;0.05;Elektronika",
        ].join("\n");

        const res = await request(app)
            .post("/init")
            .set("Authorization", `Bearer ${pracownikToken}`)
            .set("Content-Type", "text/csv")
            .send(csvContent);

        assert.equal(res.status, 200);
        assert.equal(res.body.addedCount, 1);
    });

    it("zwraca 409 Conflict, gdy w bazie znajdują się już produkty", async () => {
        await Product.create({
            name: "Istniejący produkt",
            description: "Opis",
            price: 10,
            weight: 0.1,
            category: defaultCategory._id,
        });

        const res = await request(app)
            .post("/init")
            .set("Authorization", `Bearer ${pracownikToken}`)
            .send([
                {
                    name: "Nowy produkt",
                    description: "Opis",
                    price: 20,
                    weight: 0.2,
                    category: "Elektronika",
                },
            ]);

        assert.equal(res.status, 409);
        assert.match(res.headers["content-type"], /application\/problem\+json/);
        assert.equal(await Product.countDocuments(), 1);
    });

    it("odrzuca cały plik (422) i nie dodaje żadnego produktu, gdy jeden rekord ma błędne dane lub duplikat", async () => {
        const payload = [
            {
                name: "Poprawny produkt",
                description: "Opis",
                price: 100,
                weight: 1.0,
                category: "Elektronika",
            },
            {
                name: "Poprawny produkt",
                description: "Duplikat nazwy",
                price: -10,
                weight: 0.5,
                category: "NieistniejacaKategoria",
            },
        ];

        const res = await request(app)
            .post("/init")
            .set("Authorization", `Bearer ${pracownikToken}`)
            .send(payload);

        assert.equal(res.status, 422);
        assert.match(res.headers["content-type"], /application\/problem\+json/);
        assert.ok(res.body.errors);
        assert.equal(await Product.countDocuments(), 0);
    });
});

describe("POST i GET /orders/:id/opinions (D4)", () => {
    async function createOrderWithStatus(targetStatusName, ownerToken = klient1Token) {
        const prod = await Product.create({
            name: "Produkt testowy",
            description: "Opis produktu",
            price: 100,
            weight: 0.5,
            category: defaultCategory._id,
        });

        const orderRes = await request(app)
            .post("/orders")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                username: "Marek Testowy",
                email: "marek@example.com",
                phone: "500600700",
                products: [{ product: String(prod._id), quantity: 1 }],
            });

        const orderId = orderRes.body._id;

        if (
            targetStatusName === "Zatwierdzone" ||
            targetStatusName === "Zrealizowane"
        ) {
            await request(app)
                .patch(`/orders/${orderId}/status`)
                .set("Authorization", `Bearer ${pracownikToken}`)
                .send({ statusId: String(statusesByName.get("Zatwierdzone")._id) });
        }
        if (targetStatusName === "Zrealizowane") {
            await request(app)
                .patch(`/orders/${orderId}/status`)
                .set("Authorization", `Bearer ${pracownikToken}`)
                .send({ statusId: String(statusesByName.get("Zrealizowane")._id) });
        }
        if (targetStatusName === "Anulowane") {
            await request(app)
                .patch(`/orders/${orderId}/status`)
                .set("Authorization", `Bearer ${pracownikToken}`)
                .send({ statusId: String(statusesByName.get("Anulowane")._id) });
        }

        return orderId;
    }

    it("dodaje opinię przez autora zamówienia (201) i pozwala ją odczytać autorowi oraz PRACOWNIKOWI (200)", async () => {
        const orderId = await createOrderWithStatus("Zrealizowane", klient1Token);

        const postRes = await request(app)
            .post(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient1Token}`)
            .send({ rating: 5, content: "Szybka realizacja i świetny kontakt!" });

        assert.equal(postRes.status, 201);
        assert.equal(postRes.body.rating, 5);
        assert.equal(postRes.body.content, "Szybka realizacja i świetny kontakt!");
        assert.ok(postRes.body.createdAt);

        const getOwnerRes = await request(app)
            .get(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient1Token}`);
        assert.equal(getOwnerRes.status, 200);
        assert.equal(getOwnerRes.body.rating, 5);

        const getStaffRes = await request(app)
            .get(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${pracownikToken}`);
        assert.equal(getStaffRes.status, 200);
        assert.equal(getStaffRes.body.content, "Szybka realizacja i świetny kontakt!");
    });

    it("blokuje dodanie i odczyt opinii przez innego klienta (403 Forbidden)", async () => {
        const orderId = await createOrderWithStatus("Zrealizowane", klient1Token);

        const otherCreateRes = await request(app)
            .post(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient2Token}`)
            .send({ rating: 1, content: "Podszywam się pod innego klienta" });
        assert.equal(otherCreateRes.status, 403);

        await request(app)
            .post(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient1Token}`)
            .send({ rating: 5, content: "Właściwa opinia" });

        const otherReadRes = await request(app)
            .get(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient2Token}`);
        assert.equal(otherReadRes.status, 403);
    });

    it("pozwala dodać opinię dla zamówienia ANULOWANEGO", async () => {
        const orderId = await createOrderWithStatus("Anulowane", klient1Token);

        const res = await request(app)
            .post(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient1Token}`)
            .send({ rating: 3, content: "Anulowałem z własnej winy, obsługa OK." });

        assert.equal(res.status, 201);
    });

    it("odrzuca opinię dla zamówienia NIEZATWIERDZONEGO lub ZATWIERDZONEGO (409 Conflict)", async () => {
        const orderId = await createOrderWithStatus("Zatwierdzone", klient1Token);

        const res = await request(app)
            .post(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient1Token}`)
            .send({ rating: 4, content: "Za wcześnie na opinię" });

        assert.equal(res.status, 409);
        assert.match(res.headers["content-type"], /application\/problem\+json/);
    });

    it("odrzuca próbę ponownego dodania opinii do tego samego zamówienia (409 Conflict)", async () => {
        const orderId = await createOrderWithStatus("Zrealizowane", klient1Token);

        await request(app)
            .post(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient1Token}`)
            .send({ rating: 5, content: "Pierwsza opinia" });

        const secondRes = await request(app)
            .post(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient1Token}`)
            .send({ rating: 2, content: "Druga opinia" });

        assert.equal(secondRes.status, 409);
        assert.match(secondRes.headers["content-type"], /application\/problem\+json/);
    });

    it("odrzuca opinię z niepoprawną oceną lub pustą treścią (422 Unprocessable Content)", async () => {
        const orderId = await createOrderWithStatus("Zrealizowane", klient1Token);

        const res = await request(app)
            .post(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient1Token}`)
            .send({ rating: 6, content: "   " });

        assert.equal(res.status, 422);
        assert.match(res.headers["content-type"], /application\/problem\+json/);
        assert.ok(res.body.errors?.rating);
        assert.ok(res.body.errors?.content);
    });

    it("zwraca 404 Not Found przy próbie pobrania opinii dla zamówienia bez opinii", async () => {
        const orderId = await createOrderWithStatus("Zrealizowane", klient1Token);

        const res = await request(app)
            .get(`/orders/${orderId}/opinions`)
            .set("Authorization", `Bearer ${klient1Token}`);

        assert.equal(res.status, 404);
        assert.match(res.headers["content-type"], /application\/problem\+json/);
    });
});