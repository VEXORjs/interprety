import { orderStatusRepository } from "../repositories/orderStatusRepository.js";
import { handleError } from "../utils/problemDetails.js";

export const orderStatusController = {
    async getAll(req, res) {
        try {
            res.json(await orderStatusRepository.findAll());
        } catch (err) {
            return handleError(res, err);
        }
    },
};