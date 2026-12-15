import { orderStatusRepository } from "../repositories/orderStatusRepository.js";
import { StatusCodes } from "http-status-codes";

export const orderStatusController = {
  async getAll(req, res) {
    try {
      res.json(await orderStatusRepository.findAll());
    } catch (err) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Błąd pobierania statusów zamówienia" });
    }
  },
};