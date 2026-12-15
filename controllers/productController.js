import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { productService } from "../services/productService.js";
import { handleError, sendProblem } from "../utils/problemDetails.js";

export const productController = {
  async getAll(req, res) {
    try {
      const products = await productService.getAll();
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
        "Nieprawidłowe ID produktu.",
      );
    }
    try {
      const product = await productService.getById(req.params.id);
      if (!product) {
        return sendProblem(
          res,
          StatusCodes.NOT_FOUND,
          "Not Found",
          "Nie znaleziono produktu.",
        );
      }
      return res.status(StatusCodes.OK).json(product);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async create(req, res) {
    try {
      const created = await productService.create(req.body);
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
        "Nieprawidłowe ID produktu.",
      );
    }
    try {
      const { _id, id, ...updateData } = req.body;
      const updated = await productService.update(
        req.params.id,
        updateData,
      );
      if (!updated) {
        return sendProblem(
          res,
          StatusCodes.NOT_FOUND,
          "Not Found",
          "Nie znaleziono produktu.",
        );
      }
      return res.status(StatusCodes.OK).json(updated);
    } catch (err) {
      return handleError(res, err, "Dane produktu nie przeszły walidacji.");
    }
  },

  async delete(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendProblem(
        res,
        StatusCodes.BAD_REQUEST,
        "Bad Request",
        "Nieprawidłowe ID produktu.",
      );
    }
    try {
      await productService.delete(req.params.id);
      return res.status(StatusCodes.NO_CONTENT).send();
    } catch (err) {
      return handleError(res, err, "Nie udało się usunąć produktu.");
    }
  },

  async generateSeoDescription(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendProblem(
        res,
        StatusCodes.BAD_REQUEST,
        "Bad Request",
        "Nieprawidłowe ID produktu.",
      );
    }
    try {
      const seoDescription = await productService.generateSeoDescription(
        req.params.id,
      );
      return res
        .status(StatusCodes.OK)
        .json({ message: "Opis SEO został wygenerowany.", seoDescription });
    } catch (err) {
      return handleError(res, err, "Nie udało się wygenerować opisu SEO.");
    }
  },
};
