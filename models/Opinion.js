import mongoose from "mongoose";

const opinionSchema = new mongoose.Schema(
    {
        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: [true, "Identyfikator zamówienia jest wymagany."],
            unique: true,
        },
        rating: {
            type: Number,
            required: [true, "Ocena jest wymagana."],
            validate: {
                validator: (v) =>
                    typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5,
                message: "Ocena musi być liczbą całkowitą z zakresu od 1 do 5.",
            },
        },
        content: {
            type: String,
            required: [true, "Treść opinii jest wymagana."],
            trim: true,
            minlength: [1, "Opinia nie może zawierać pustej treści."],
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
    }
);

export const Opinion = mongoose.model("Opinion", opinionSchema);