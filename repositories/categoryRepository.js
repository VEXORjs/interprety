import { Category } from "../models/Category.js";

export const categoryRepository = {
  findAll: () => Category.find(),
  findById: (id) => Category.findById(id),
};
