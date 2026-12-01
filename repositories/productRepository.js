import { Product } from "../models/Product.js";

export const productRepository = {
  findAll: () => Product.find().populate("category"),
  findById: (id) => Product.findById(id).populate("category"),
  findByIds: (ids) => Product.find({ _id: { $in: ids } }),
  create: (data) => Product.create(data),
  updateById: (id, data) =>
    Product.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    }).populate("category"),
};
