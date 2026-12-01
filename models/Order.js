import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  products: [
    {
      product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      },
      quantity: {
        type: Number,
        required: true,
        min: 1,
        validate: {
          validator: Number.isInteger,
          message: "{VALUE} nie jest liczbą całkowitą",
        },
      },
      unitPrice: { type: Number, required: true, min: 0 },
    },
  ],
  status: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "OrderStatus",
    required: true,
  },
  createdAt: { type: Date, default: Date.now },
  approvedAt: { type: Date, default: null },
});

export const Order = mongoose.model("Order", orderSchema);
