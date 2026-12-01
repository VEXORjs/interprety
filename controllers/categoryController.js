import { categoryRepository } from "../repositories/categoryRepository.js";

export const categoryController = {
  async getAll(req, res) {
    try {
      res.json(await categoryRepository.findAll());
    } catch (err) {
      res.status(500).json({ error: "Błąd pobierania kategorii" });
    }
  },
};