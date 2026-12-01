import { OrderStatus } from "../models/OrderStatus.js";

export const orderStatusRepository = {
  findAll: () => OrderStatus.find(),
  findById: (id) => OrderStatus.findById(id),
  findByName: (name) => OrderStatus.findOne({ name }),
};
