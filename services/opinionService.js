import { StatusCodes } from "http-status-codes";
import { orderRepository } from "../repositories/orderRepository.js";
import { opinionRepository } from "../repositories/opinionRepository.js";
import { AppError } from "../utils/problemDetails.js";

const ALLOWED_ORDER_STATUSES = new Set(["Zrealizowane", "Anulowane"]);

export const opinionService = {
    async getOpinionByOrderId(orderId, currentUser) {
        const order = await orderRepository.findById(orderId);
        if (!order) {
            throw new AppError(
                StatusCodes.NOT_FOUND,
                "Not Found",
                "Nie znaleziono zamówienia."
            );
        }

        const ownerId = String(order.user?._id ?? order.user);
        if (currentUser?.role === "KLIENT" && ownerId !== currentUser.id) {
            throw new AppError(
                StatusCodes.FORBIDDEN,
                "Forbidden",
                "Brak dostępu do opinii dotyczącej zamówienia innego użytkownika."
            );
        }

        const opinion = await opinionRepository.findByOrderId(orderId);
        if (!opinion) {
            throw new AppError(
                StatusCodes.NOT_FOUND,
                "Not Found",
                "Zamówienie nie posiada jeszcze opinii."
            );
        }

        return opinion;
    },

    async createOpinion(orderId, payload, currentUser) {
        const order = await orderRepository.findById(orderId);
        if (!order) {
            throw new AppError(
                StatusCodes.NOT_FOUND,
                "Not Found",
                "Nie znaleziono zamówienia."
            );
        }

        const ownerId = String(order.user?._id ?? order.user);
        if (currentUser?.role === "KLIENT" && ownerId !== currentUser.id) {
            throw new AppError(
                StatusCodes.FORBIDDEN,
                "Forbidden",
                "Opinię może dodać wyłącznie użytkownik, który złożył zamówienie."
            );
        }

        const currentStatus = order.status?.name;
        if (!ALLOWED_ORDER_STATUSES.has(currentStatus)) {
            throw new AppError(
                StatusCodes.CONFLICT,
                "Conflict",
                `Opinię można dodać tylko do zamówienia o statusie "Zrealizowane" lub "Anulowane" (aktualny status: "${currentStatus}").`
            );
        }

        const existingOpinion = await opinionRepository.findByOrderId(orderId);
        if (existingOpinion) {
            throw new AppError(
                StatusCodes.CONFLICT,
                "Conflict",
                "Opinia do tego zamówienia została już dodana."
            );
        }

        const errors = {};
        const rating = payload?.rating;
        const content = payload?.content;

        if (
            typeof rating !== "number" ||
            !Number.isInteger(rating) ||
            rating < 1 ||
            rating > 5
        ) {
            errors.rating = "Ocena musi być liczbą całkowitą z zakresu od 1 do 5.";
        }

        if (typeof content !== "string" || content.trim().length === 0) {
            errors.content = "Treść opinii jest wymagana i nie może być pusta.";
        }

        if (Object.keys(errors).length > 0) {
            throw new AppError(
                StatusCodes.UNPROCESSABLE_ENTITY,
                "Unprocessable Content",
                "Dane opinii nie przeszły walidacji.",
                errors
            );
        }

        return await opinionRepository.create({
            order: orderId,
            rating,
            content: content.trim(),
        });
    },
};