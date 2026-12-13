import { categoryRepository } from "../repositories/categoryRepository.js";
import { StatusCodes } from "http-status-codes";

export const categoryController = {
  async getAll(req, res) {
    try {
      res.json(await categoryRepository.findAll());
    } catch (err) {
      res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Błąd pobierania kategorii" });
    }
  },
};