import { StatusCodes } from "http-status-codes";
import { initService } from "../services/initService.js";
import { parseCsvProducts, parseJsonProducts } from "../utils/fileParser.js";
import { AppError, handleError } from "../utils/problemDetails.js";

export const initController = {
    async initialize(req, res) {
        try {
            let items;

            if (req.file) {
                const content = req.file.buffer.toString("utf-8");
                const filename = req.file.originalname.toLowerCase();
                const mimetype = req.file.mimetype.toLowerCase();

                if (filename.endsWith(".csv") || mimetype.includes("csv")) {
                    items = parseCsvProducts(content);
                } else if (filename.endsWith(".json") || mimetype.includes("json")) {
                    items = parseJsonProducts(content);
                } else {
                    throw new AppError(
                        StatusCodes.BAD_REQUEST,
                        "Bad Request",
                        "Nieobsługiwany format pliku. Wymagany jest plik JSON lub CSV."
                    );
                }
            } else if (typeof req.body === "string") {
                const contentType = (req.headers["content-type"] || "").toLowerCase();
                if (contentType.includes("csv")) {
                    items = parseCsvProducts(req.body);
                } else {
                    throw new AppError(
                        StatusCodes.BAD_REQUEST,
                        "Bad Request",
                        "Nieobsługiwany format danych. Prześlij plik lub dane w formacie JSON lub CSV."
                    );
                }
            } else if (
                req.body &&
                typeof req.body === "object" &&
                (Array.isArray(req.body) || Object.keys(req.body).length > 0)
            ) {
                items = parseJsonProducts(req.body);
            } else {
                throw new AppError(
                    StatusCodes.BAD_REQUEST,
                    "Bad Request",
                    "Brak danych wejściowych. Prześlij plik lub dane w formacie JSON lub CSV."
                );
            }

            const result = await initService.initializeProducts(items);
            return res.status(StatusCodes.OK).json(result);
        } catch (err) {
            return handleError(res, err);
        }
    },
};