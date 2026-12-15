import { Category } from "../models/Category.js";

export const categoryRepository = {
  async findAll() {
    return await Category.find();
  },

  async findById(id) {
    return await Category.findById(id);
  },
};