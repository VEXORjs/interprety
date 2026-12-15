import mongoose from "mongoose";

export const ORDER_STATUSES = [
    "Niezatwierdzone",
    "Zatwierdzone",
    "Anulowane",
    "Zrealizowane",
];

const orderStatusSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        enum: ORDER_STATUSES,
    },
});

export const OrderStatus = mongoose.model("OrderStatus", orderStatusSchema);