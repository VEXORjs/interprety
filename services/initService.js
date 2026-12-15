import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { Product } from "../models/Product.js";
import { productRepository } from "../repositories/productRepository.js";
import { categoryRepository } from "../repositories/categoryRepository.js";
import { AppError, formatMongooseErrors } from "../utils/problemDetails.js";

export const initService = {
    async initializeProducts(rawItems) {
        const existingProductsCount = await productRepository.count();
        if (existingProductsCount > 0) {
            throw new AppError(
                StatusCodes.CONFLICT,
                "Conflict",
                "Baza danych zawiera już produkty. Inicjalizacja jest możliwa wyłącznie dla pustej bazy produktów."
            );
        }

        const categories = await categoryRepository.findAll();
        const categoryById = new Map(categories.map((cat) => [String(cat._id), cat._id]));
        const categoryByName = new Map(
            categories.map((cat) => [cat.name.trim().toLowerCase(), cat._id])
        );

        const errors = {};
        const seenNames = new Set();
        const validatedDocs = [];

        for (let i = 0; i < rawItems.length; i++) {
            const item = rawItems[i];
            const prefix = `products[${i}]`;

            if (!item || typeof item !== "object" || Array.isArray(item)) {
                errors[prefix] = "Pozycja produktu musi być obiektem.";
                continue;
            }

            const normalizedName =
                typeof item.name === "string" ? item.name.trim().toLowerCase() : "";

            if (normalizedName) {
                if (seenNames.has(normalizedName)) {
                    errors[`${prefix}.name`] =
                        `Duplikat produktu o nazwie "${item.name.trim()}" w przesłanych danych.`;
                } else {
                    seenNames.add(normalizedName);
                }
            }

            let resolvedCategoryId = null;
            if (typeof item.category === "string" && item.category.trim() !== "") {
                const rawCat = item.category.trim();
                if (mongoose.Types.ObjectId.isValid(rawCat) && categoryById.has(rawCat)) {
                    resolvedCategoryId = categoryById.get(rawCat);
                } else if (categoryByName.has(rawCat.toLowerCase())) {
                    resolvedCategoryId = categoryByName.get(rawCat.toLowerCase());
                }
            }

            if (!resolvedCategoryId) {
                errors[`${prefix}.category`] =
                    `Podana kategoria "${item.category ?? ""}" nie istnieje w bazie danych.`;
            }

            const productCandidate = new Product({
                name: item.name,
                description: item.description,
                price: item.price,
                weight: item.weight,
                category: resolvedCategoryId || new mongoose.Types.ObjectId(),
            });

            try {
                await productCandidate.validate();
            } catch (validationError) {
                const formatted = formatMongooseErrors(validationError);
                for (const [field, message] of Object.entries(formatted)) {
                    if (field === "category" && !resolvedCategoryId) continue;
                    if (!errors[`${prefix}.${field}`]) {
                        errors[`${prefix}.${field}`] = message;
                    }
                }
            }

            if (Object.keys(errors).length === 0) {
                validatedDocs.push({
                    name: productCandidate.name,
                    description: productCandidate.description,
                    price: productCandidate.price,
                    weight: productCandidate.weight,
                    category: resolvedCategoryId,
                });
            }
        }

        if (Object.keys(errors).length > 0) {
            throw new AppError(
                StatusCodes.UNPROCESSABLE_ENTITY,
                "Unprocessable Content",
                "Dane produktów w pliku nie przeszły walidacji. Żaden produkt nie został dodany.",
                errors
            );
        }

        const inserted = await productRepository.insertMany(validatedDocs);

        return {
            message: "Baza produktów została pomyślnie zainicjalizowana.",
            addedCount: inserted.length,
        };
    },
};