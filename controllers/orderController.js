import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { orderService } from "../services/orderService.js";
import { handleError, sendProblem } from "../utils/problemDetails.js";

export const orderController = {
  async getAll(req, res) {
    try {
      const filter = {};
      if (req.query.username) filter.username = req.query.username;
      if (req.query.status) {
        if (!mongoose.Types.ObjectId.isValid(req.query.status)) {
          return sendProblem(
            res,
            StatusCodes.BAD_REQUEST,
            "Bad Request",
            "Nieprawidłowe ID statusu."
          );
        }
        filter.status = req.query.status;
      }
      const orders = await orderService.getOrders(filter, req.user);
      return res.status(StatusCodes.OK).json(orders);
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
        "Nieprawidłowe ID zamówienia."
      );
    }
    try {
      const order = await orderService.getOrderById(req.params.id, req.user);
      if (!order) {
        return sendProblem(
          res,
          StatusCodes.NOT_FOUND,
          "Not Found",
          "Nie znaleziono zamówienia."
        );
      }
      return res.status(StatusCodes.OK).json(order);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async create(req, res) {
    try {
      const created = await orderService.createOrder(req.body, req.user);
      return res.status(StatusCodes.CREATED).json(created);
    } catch (err) {
      return handleError(res, err, "Dane zamówienia nie przeszły walidacji.");
    }
  },

  async changeOrderStatus(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendProblem(
        res,
        StatusCodes.BAD_REQUEST,
        "Bad Request",
        "Nieprawidłowe ID zamówienia."
      );
    }
    try {
      const updatedOrder = await orderService.changeOrderStatus(
        req.params.id,
        req.body.statusId
      );
      return res.status(StatusCodes.OK).json(updatedOrder);
    } catch (err) {
      return handleError(res, err);
    }
  },
};