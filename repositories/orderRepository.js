import { Order } from '../models/Order.js';

export const orderRepository = {
    findOrders: async (filter = {}) => {
       return Order.find(filter).populate("status").populate("products.product");
    },
    findById: async (id) => {
       return Order.findById(id).populate("status").populate("products.product");
    },
    createOrder: async (orderData) => {
        return Order.create(orderData);
    },
    updateById: async (id, updateData) => {
        return Order.findByIdAndUpdate(id, updateData, 
            { new: true, runValidators: true }).
            populate("status").populate("products.product");
        },
    deleteById: async (id) => {
        return Order.findByIdAndDelete(id);
    }
};