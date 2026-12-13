import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { productRepository } from "../repositories/productRepository.js";
import { categoryRepository } from "../repositories/categoryRepository.js";
import { AppError } from "../utils/problemDetails.js";

async function validateCategory(categoryId) {
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    throw new AppError(
      StatusCodes.UNPROCESSABLE_ENTITY,
      "Unprocessable Content",
      "Dane produktu nie przeszły walidacji.",
      { category: "Niepoprawny format identyfikatora kategorii." }
    );
  }

  const category = await categoryRepository.findById(categoryId);
  if (!category) {
    throw new AppError(
      StatusCodes.UNPROCESSABLE_ENTITY,
      "Unprocessable Content",
      "Dane produktu nie przeszły walidacji.",
      { category: "Wybrana kategoria nie istnieje." }
    );
  }
}

export const productService = {
  async getAllProducts() {
    return await productRepository.findAll();
  },

  async getProductById(id) {
    return await productRepository.findById(id);
  },

  async createProduct(productData) {
    if (productData.category !== undefined) {
      await validateCategory(productData.category);
    }

    return await productRepository.create(productData);
  },

  async updateProduct(id, updateData) {
    if (updateData.category !== undefined) {
      await validateCategory(updateData.category);
    }

    return await productRepository.updateById(id, updateData);
  },
};