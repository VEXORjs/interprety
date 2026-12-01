import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, required: false, default: "" },
    price: { type: Number, required: true, min: 0 },
    weight: { type: Number, required: true, min: 0 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true }
});

export const Product = mongoose.model("Product", productSchema);