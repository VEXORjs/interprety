import { Order } from "../models/Order.js";

export const orderRepository = {
  async findAll(filter = {}) {
    return await Order.find(filter)
      .populate("status")
      .populate("products.product");
  },

  async findById(id) {
    return await Order.findById(id)
      .populate("status")
      .populate("products.product");
  },

  async create(data) {
    const created = await Order.create(data);
    return await created.populate(["status", "products.product"]);
  },

  async updateById(id, data) {
    return await Order.findByIdAndUpdate(id, data, {
      returnDocument: "after",
      runValidators: true,
    })
      .populate("status")
      .populate("products.product");
  },
};