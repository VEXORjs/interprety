import { orderRepository } from "../repositories/orderRepository.js";
import { productRepository } from "../repositories/productRepository.js";
import { orderStatusRepository } from "../repositories/orderStatusRepository.js";

const ALLOWED_ORDER_STATUSES = {
  NIEZATWIERDZONE: ["ZATWIERDZONE", "ANULOWANE"],
  ZATWIERDZONE: ["ZREALIZOWANE", "ANULOWANE"],
  ANULOWANE: [],
  ZREALIZOWANE: [],
};

export const orderService = {
  getOrders: async (filter = {}) => {
    return await orderRepository.findOrders(filter);
  },
  getOrderById: async (id) => {
    return await orderRepository.findOrderById(id);
  },

  createOrder: async (username, email, phone, products) => {
    const ids = products.map((product) => product.id);
    const dbProducts = await productRepository.findProductsByIds(ids);
    const productMap = new Map(
      dbProducts.map((product) => [product._id.toString(), product]),
    );

    const orderItems = products.map((product) => {
      const dbProduct = productMap.get(product.id);
      if (!dbProduct) {
        throw new Error(`Produkt nie istnieje: ${product.id}`);
      }
      return {
        product: dbProduct._id,
        quantity: product.quantity,
        price: dbProduct.price,
      };
    });

    const initialStatus =
      await orderStatusRepository.findByName("NIEZATWIERDZONE");
    return await orderRepository.createOrder({
      username,
      email,
      phone,
      items: orderItems,
      status: initialStatus._id,
    });
  },

  async changeOrderStatus(orderId, newStatusId) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) {
      throw new Error(`Zamówienie o ID ${orderId} nie istnieje.`);
    }

    const newStatus = await orderStatusRepository.findById(newStatusId);
    if (!newStatus) {
      throw new Error(`Status o ID ${newStatusId} nie istnieje.`);
    }

    const allowedStatuses = ALLOWED_ORDER_STATUSES[order.status.name] || [];
    if (!allowedStatuses.includes(newStatus.name)) {
      throw new Error(
        `Nie można zmienić statusu z ${order.status.name} na ${newStatus.name}.`,
      );
    }

    const updateData = {
      status: newStatus._id,
    };
    if (newStatus.name === "ZATWIERDZONE") {
      updateData.approvedAt = new Date();
    }

    return await orderRepository.updateById(orderId, updateData);
  },
};
