import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { productService } from "../services/productService.js";
import { handleError, sendProblem } from "../utils/problemDetails.js";

export const productController = {
  async getAll(req, res) {
    try {
      const products = await productService.getAllProducts();
      return res.status(StatusCodes.OK).json(products);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getById(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendProblem(
        res,
        StatusCodes.BAD_REQUEST,
        "Bad Request",
        "Nieprawidłowe ID produktu."
      );
    }
    try {
      const product = await productService.getProductById(req.params.id);
      if (!product) {
        return sendProblem(
          res,
          StatusCodes.NOT_FOUND,
          "Not Found",
          "Nie znaleziono produktu."
        );
      }
      return res.status(StatusCodes.OK).json(product);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async create(req, res) {
    try {
      const created = await productService.createProduct(req.body);
      return res.status(StatusCodes.CREATED).json(created);
    } catch (err) {
      return handleError(res, err, "Dane produktu nie przeszły walidacji.");
    }
  },

  async update(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendProblem(
        res,
        StatusCodes.BAD_REQUEST,
        "Bad Request",
        "Nieprawidłowe ID produktu."
      );
    }
    try {
      const { _id, id, ...updateData } = req.body;
      const updated = await productService.updateProduct(
        req.params.id,
        updateData
      );
      if (!updated) {
        return sendProblem(
          res,
          StatusCodes.NOT_FOUND,
          "Not Found",
          "Nie znaleziono produktu."
        );
      }
      return res.status(StatusCodes.OK).json(updated);
    } catch (err) {
      return handleError(res, err, "Dane produktu nie przeszły walidacji.");
    }
  },
};