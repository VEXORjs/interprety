import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    login: {
      type: String,
      required: [true, "Login jest wymagany."],
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Hasło jest wymagane."],
    },
    role: {
      type: String,
      enum: {
        values: ["KLIENT", "PRACOWNIK"],
        message: "Rola musi być jedną z wartości: KLIENT, PRACOWNIK.",
      },
      required: [true, "Rola użytkownika jest wymagana."],
    },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);