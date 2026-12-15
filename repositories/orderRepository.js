import { Order } from "../models/Order.js";

export const orderRepository = {
  async findAll(filter = {}) {
    return await Order.find(filter)
      .populate("status")
      .populate("products.product")
      .populate("user", "login role");
  },

  async findById(id) {
    return await Order.findById(id)
      .populate("status")
      .populate("products.product")
      .populate("user", "login role");
  },

  async create(data) {
    const created = await Order.create(data);
    return await created.populate([
      "status",
      "products.product",
      { path: "user", select: "login role" },
    ]);
  },

  async updateById(id, data) {
    return await Order.findByIdAndUpdate(id, data, {
      returnDocument: "after",
      runValidators: true,
    })
      .populate("status")
      .populate("products.product")
      .populate("user", "login role");
  },

  async findByUserId(userId) {
    return await this.findAll({ user: userId });
  },
};
