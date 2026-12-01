import { orderStatusRepository } from "../repositories/orderStatusRepository.js";

export const orderStatusController = {
  async getAll(req, res) {
    try {
      res.json(await orderStatusRepository.findAll());
    } catch (err) {
      res.status(500).json({ error: "Błąd pobierania statusów zamówienia" });
    }
  },
};