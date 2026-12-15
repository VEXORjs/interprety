import { Opinion } from "../models/Opinion.js";

export const opinionRepository = {
    async findByOrderId(orderId) {
        return await Opinion.findOne({ order: orderId });
    },

    async create(data) {
        return await Opinion.create(data);
    },
};