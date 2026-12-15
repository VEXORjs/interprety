import { OrderStatus } from "../models/OrderStatus.js";

export const orderStatusRepository = {
  async findAll() {
    return await OrderStatus.find();
  },

  async findById(id) {
    return await OrderStatus.findById(id);
  },

  async findByName(name) {
    return await OrderStatus.findOne({ name });
  },
};