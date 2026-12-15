import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { orderRepository } from "../repositories/orderRepository.js";
import { productRepository } from "../repositories/productRepository.js";
import { orderStatusRepository } from "../repositories/orderStatusRepository.js";
import { AppError } from "../utils/problemDetails.js";

const ALLOWED_TRANSITIONS = new Map([
  ["Niezatwierdzone", ["Zatwierdzone", "Anulowane"]],
  ["Zatwierdzone", ["Zrealizowane", "Anulowane"]],
  ["Zrealizowane", []],
  ["Anulowane", []],
]);

export const orderService = {
  async getOrders(filter = {}, currentUser) {
    const queryFilter = { ...filter };

    if (currentUser?.role === "KLIENT") {
      queryFilter.user = currentUser.id;
    }

    return await orderRepository.findAll(queryFilter);
  },

  async getOrderById(id, currentUser) {
    const order = await orderRepository.findById(id);
    if (!order) {
      return null;
    }

    const ownerId = String(order.user?._id ?? order.user);
    if (currentUser?.role === "KLIENT" && ownerId !== currentUser.id) {
      throw new AppError(
        StatusCodes.FORBIDDEN,
        "Forbidden",
        "Brak dostępu do zamówienia innego użytkownika.",
      );
    }

    return order;
  },

  async createOrder(orderData, currentUser) {
    let enrichedProducts = orderData.products;

    if (Array.isArray(orderData.products) && orderData.products.length > 0) {
      const rawIds = orderData.products.map((item) => item.product);

      if (rawIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
        throw new AppError(
          StatusCodes.UNPROCESSABLE_ENTITY,
          "Unprocessable Content",
          "Dane zamówienia nie przeszły walidacji.",
          { products: "Niepoprawny format identyfikatora produktu." },
        );
      }

      const uniqueIds = new Set(rawIds.map((id) => String(id)));
      const foundProducts = await productRepository.findByIds([...uniqueIds]);

      if (foundProducts.length !== uniqueIds.size) {
        throw new AppError(
          StatusCodes.UNPROCESSABLE_ENTITY,
          "Unprocessable Content",
          "Dane zamówienia nie przeszły walidacji.",
          { products: "Co najmniej jeden z wybranych produktów nie istnieje." },
        );
      }

      const productMap = new Map(
        foundProducts.map((product) => [String(product._id), product]),
      );

      enrichedProducts = orderData.products.map((item) => {
        const product = productMap.get(String(item.product));
        return {
          product: item.product,
          quantity: item.quantity,
          price: product.price,
        };
      });
    }

    const defaultStatus =
      await orderStatusRepository.findByName("Niezatwierdzone");
    if (!defaultStatus) {
      console.error(
        'Błąd konfiguracji: brak statusu "Niezatwierdzone" w bazie danych.',
      );
      throw new AppError(
        StatusCodes.INTERNAL_SERVER_ERROR,
        "Internal Server Error",
        "Wystąpił błąd konfiguracji serwera podczas tworzenia zamówienia.",
      );
    }

    const { user, ...safeOrderData } = orderData;

    return await orderRepository.create({
      ...safeOrderData,
      username: safeOrderData.username || currentUser.login,
      user: currentUser.id,
      products: enrichedProducts,
      status: defaultStatus._id,
      approvalDate: null,
    });
  },

  async changeOrderStatus(orderId, statusId) {
    if (!statusId || !mongoose.Types.ObjectId.isValid(statusId)) {
      throw new AppError(
        StatusCodes.UNPROCESSABLE_ENTITY,
        "Unprocessable Content",
        "Dane zmiany statusu nie przeszły walidacji.",
        { statusId: "Wymagany jest poprawny identyfikator statusu." },
      );
    }

    const order = await orderRepository.findById(orderId);
    if (!order) {
      throw new AppError(
        StatusCodes.NOT_FOUND,
        "Not Found",
        "Nie znaleziono zamówienia.",
      );
    }

    const targetStatus = await orderStatusRepository.findById(statusId);
    if (!targetStatus) {
      throw new AppError(
        StatusCodes.UNPROCESSABLE_ENTITY,
        "Unprocessable Content",
        "Dane zmiany statusu nie przeszły walidacji.",
        { statusId: "Wybrany status zamówienia nie istnieje." },
      );
    }

    const currentStatusName = order.status?.name;
    const allowedNext = ALLOWED_TRANSITIONS.get(currentStatusName) || [];

    if (!allowedNext.includes(targetStatus.name)) {
      throw new AppError(
        StatusCodes.CONFLICT,
        "Conflict",
        `Nie można zmienić statusu zamówienia z "${currentStatusName}" na "${targetStatus.name}".`,
      );
    }

    return await orderRepository.updateById(orderId, {
      status: targetStatus._id,
      approvalDate:
        targetStatus.name === "Zatwierdzone" ? new Date() : order.approvalDate,
    });
  },
};