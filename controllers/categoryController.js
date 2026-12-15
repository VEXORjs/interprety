import { categoryRepository } from "../repositories/categoryRepository.js";
import { handleError } from "../utils/problemDetails.js";

export const categoryController = {
    async getAll(req, res) {
        try {
            res.json(await categoryRepository.findAll());
        } catch (err) {
            return handleError(res, err);
        }
    },
};