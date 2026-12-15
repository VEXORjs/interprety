import mongoose from "mongoose";
import { StatusCodes } from "http-status-codes";
import { opinionService } from "../services/opinionService.js";
import { handleError, sendProblem } from "../utils/problemDetails.js";

export const opinionController = {
    async getByOrderId(req, res) {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return sendProblem(
                res,
                StatusCodes.BAD_REQUEST,
                "Bad Request",
                "Nieprawidłowe ID zamówienia."
            );
        }

        try {
            const opinion = await opinionService.getOpinionByOrderId(
                req.params.id,
                req.user
            );
            return res.status(StatusCodes.OK).json(opinion);
        } catch (err) {
            return handleError(res, err);
        }
    },

    async create(req, res) {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return sendProblem(
                res,
                StatusCodes.BAD_REQUEST,
                "Bad Request",
                "Nieprawidłowe ID zamówienia."
            );
        }

        try {
            const created = await opinionService.createOpinion(
                req.params.id,
                req.body,
                req.user
            );
            return res.status(StatusCodes.CREATED).json(created);
        } catch (err) {
            return handleError(res, err, "Dane opinii nie przeszły walidacji.");
        }
    },
};