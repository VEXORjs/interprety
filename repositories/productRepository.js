import { Product } from "../models/Product.js";

export const productRepository = {
    async findAll() {
        return await Product.find().populate("category");
    },

    async findById(id) {
        return await Product.findById(id).populate("category");
    },

    async findByIds(ids) {
        return await Product.find({ _id: { $in: ids } });
    },

    async count() {
        return await Product.countDocuments();
    },

    async create(data) {
        return await Product.create(data);
    },

    async insertMany(products) {
        return await Product.insertMany(products, {
            ordered: true,
            validateBeforeSave: false,
        });
    },

    async updateById(id, data) {
        return await Product.findByIdAndUpdate(id, data, {
            returnDocument: "after",
            runValidators: true,
        }).populate("category");
    },

    async delete(id) {
        return await Product.findByIdAndDelete(id);
    },
};