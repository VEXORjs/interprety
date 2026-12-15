import sanitizeHtml from "sanitize-html";
import { StatusCodes } from "http-status-codes";
import { productRepository } from "../repositories/productRepository.js";
import { AppError } from "../utils/problemDetails.js";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

const ALLOWED_HTML_TAGS = [
    "h2",
    "h3",
    "p",
    "div",
    "ul",
    "ol",
    "li",
    "strong",
    "em",
    "br",
];

export const productService = {
    async getAll(filters) {
        return productRepository.findAll(filters);
    },

    async getById(id) {
        const product = await productRepository.findById(id);
        if (!product) {
            throw new AppError(
                StatusCodes.NOT_FOUND,
                "Not Found",
                "Produkt nie został znaleziony.",
            );
        }
        return product;
    },

    async create(productData) {
        return productRepository.create(productData);
    },

    async update(id, productData) {
        const updated = await productRepository.updateById(id, productData);
        if (!updated) {
            throw new AppError(
                StatusCodes.NOT_FOUND,
                "Not Found",
                "Produkt nie został znaleziony.",
            );
        }
        return updated;
    },

    async delete(id) {
        const deleted = await productRepository.delete(id);
        if (!deleted) {
            throw new AppError(
                StatusCodes.NOT_FOUND,
                "Not Found",
                "Produkt nie został znaleziony.",
            );
        }
        return deleted;
    },

    async generateSeoDescription(id) {
        const product = await productRepository.findById(id);
        if (!product) {
            throw new AppError(
                StatusCodes.NOT_FOUND,
                "Not Found",
                "Produkt nie został znaleziony.",
            );
        }

        if (!process.env.GROQ_API_KEY) {
            throw new AppError(
                StatusCodes.BAD_GATEWAY,
                "Bad Gateway",
                "Zewnętrzne API modelu językowego nie jest dostępne.",
            );
        }

        let groqResponse;
        try {
            groqResponse = await fetch(GROQ_API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
                },
                body: JSON.stringify({
                    model: process.env.GROQ_MODEL,
                    messages: [
                        {
                            role: "system",
                            content:
                                "Jesteś copywriterem SEO. Zwróć wyłącznie czysty kod HTML używając tagów <h2>, <h3>, <p>, <div>, <ul>, <li>, <strong>, <em>. Nie używaj bloków Markdown ani żadnych dodatkowych komentarzy.",
                        },
                        {
                            role: "user",
                            content: `Wygeneruj opis SEO w formacie HTML dla produktu:
Nazwa: ${product.name}
Kategoria: ${product.category?.name || "Brak"}
Obecny opis: ${product.description}
Cena: ${product.price} PLN
Waga: ${product.weight} kg`,
                        },
                    ],
                }),
            });
        } catch {
            throw new AppError(
                StatusCodes.BAD_GATEWAY,
                "Bad Gateway",
                "Nie udało się nawiązać połączenia z zewnętrznym API modelu językowego.",
            );
        }

        if (!groqResponse.ok) {
            const errorBody =
                typeof groqResponse.text === "function" ? await groqResponse.text() : "";
            console.error("Groq API error:", groqResponse.status, errorBody);
            throw new AppError(
                StatusCodes.BAD_GATEWAY,
                "Bad Gateway",
                "Zewnętrzne API modelu językowego zwróciło błąd.",
            );
        }

        let data;
        try {
            data = await groqResponse.json();
        } catch {
            throw new AppError(
                StatusCodes.BAD_GATEWAY,
                "Bad Gateway",
                "Nieprawidłowy format odpowiedzi z API modelu językowego.",
            );
        }

        const rawContent = data?.choices?.[0]?.message?.content;
        if (typeof rawContent !== "string") {
            throw new AppError(
                StatusCodes.BAD_GATEWAY,
                "Bad Gateway",
                "Model językowy nie zwrócił treści opisu.",
            );
        }

        const withoutMarkdown = rawContent
            .replace(/^```(?:html)?\s*/i, "")
            .replace(/\s*```$/i, "")
            .trim();

        const cleanHtml = sanitizeHtml(withoutMarkdown, {
            allowedTags: ALLOWED_HTML_TAGS,
            allowedAttributes: {},
        }).trim();

        const hasHtmlTag = /<(h2|h3|p|div|ul|ol)\b/i.test(cleanHtml);
        const plainText = cleanHtml.replace(/<[^>]*>/g, "").trim();

        if (!hasHtmlTag || plainText.length === 0) {
            throw new AppError(
                StatusCodes.BAD_GATEWAY,
                "Bad Gateway",
                "Wygenerowana odpowiedź nie zawiera poprawnego opisu HTML.",
            );
        }

        return cleanHtml;
    },
};