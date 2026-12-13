import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Nazwa produktu jest wymagana."],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Opis produktu jest wymagany."],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Cena produktu jest wymagana."],
      validate: {
        validator: (v) => typeof v === "number" && v > 0,
        message: "Cena produktu musi być większa od 0.",
      },
    },
    weight: {
      type: Number,
      required: [true, "Waga produktu jest wymagana."],
      validate: {
        validator: (v) => typeof v === "number" && v > 0,
        message: "Waga produktu musi być większa od 0.",
      },
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Kategoria produktu jest wymagana."],
    },
  },
  { timestamps: true }
);

export const Product = mongoose.model("Product", productSchema);