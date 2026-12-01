import mongoose from "mongoose";
import { productRepository } from "../repositories/productRepository.js";

export const productController = {
  async getAll(req, res) {
    try {
      const products = await productRepository.findAll();
      res.json(products);
    } catch (err) {
      res.status(500).json({ error: "Błąd pobierania produktów" });
    }
  },

  async getById(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Nieprawidłowe ID produktu" });
    }
    try {
      const product = await productRepository.findById(req.params.id);
      if (!product)
        return res.status(404).json({ error: "Nie znaleziono produktu" });
      res.json(product);
    } catch (err) {
      res.status(500).json({ error: "Błąd pobierania produktu" });
    }
  },

  async create(req, res) {
    try {
      const created = await productRepository.create(req.body);
      res.status(201).json(created);
    } catch (err) {
      if (err.name === "ValidationError" || err.name === "CastError") {
        return res.status(400).json({ error: err.message });
      }
      res.status(500).json({ error: "Błąd tworzenia produktu" });
    }
  },

  async update(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Nieprawidłowe ID produktu" });
    }
    try {
      const { _id, id, ...updateData } = req.body;
      const updated = await productRepository.updateById(
        req.params.id,
        updateData,
      );
      if (!updated)
        return res.status(404).json({ error: "Nie znaleziono produktu" });
      res.json(updated);
    } catch (err) {
      if (err.name === "ValidationError" || err.name === "CastError") {
        return res.status(400).json({ error: err.message });
      }
      res.status(500).json({ error: "Błąd aktualizacji produktu" });
    }
  },
};
