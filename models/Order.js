import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Identyfikator produktu jest wymagany."],
    },
    quantity: {
      type: Number,
      required: [true, "Ilość produktu jest wymagana."],
      validate: {
        validator: (v) => Number.isInteger(v) && v > 0,
        message: "Ilość produktu musi być dodatnią liczbą całkowitą.",
      },
    },
    price: {
      type: Number,
      required: [true, "Cena produktu w chwili zamówienia jest wymagana."],
      min: [0, "Cena produktu nie może być ujemna."],
    },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "Nazwa użytkownika jest wymagana."],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Adres e-mail jest wymagany."],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Podaj poprawny adres e-mail."],
    },
    phone: {
      type: String,
      required: [true, "Numer telefonu jest wymagany."],
      trim: true,
      match: [
        /^\+?[0-9\s-]{9,15}$/,
        "Podaj poprawny numer telefonu (od 9 do 15 cyfr).",
      ],
    },
    status: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "OrderStatus",
      required: [true, "Status zamówienia jest wymagany."],
    },
    approvalDate: {
      type: Date,
      default: null,
    },
    products: {
      type: [orderItemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: "Zamówienie musi zawierać co najmniej jeden produkt.",
      },
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Identyfikator użytkownika jest wymagany."],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

orderSchema.virtual("totalPrice").get(function () {
  return this.products.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
});

export const Order = mongoose.model("Order", orderSchema);
