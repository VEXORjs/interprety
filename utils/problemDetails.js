import { StatusCodes } from "http-status-codes";

export class AppError extends Error {
    constructor(status, title, detail, errors = undefined) {
        super(detail);
        this.name = "AppError";
        this.status = status;
        this.title = title;
        this.errors = errors;
    }
}

export function sendProblem(res, status, title, detail, errors = undefined) {
    const problem = {
        type: "about:blank",
        title,
        status,
        detail,
    };

    if (errors && Object.keys(errors).length > 0) {
        problem.errors = errors;
    }

    return res
        .status(status)
        .type("application/problem+json")
        .json(problem);
}

export function formatMongooseErrors(err) {
    if (!err?.errors) return undefined;

    return Object.fromEntries(
        Object.entries(err.errors).map(([field, info]) => [field, info.message])
    );
}

export function handleError(
    res,
    err,
    validationDetail = "Dane nie przeszły walidacji."
) {
    if (err instanceof AppError) {
        return sendProblem(res, err.status, err.title, err.message, err.errors);
    }

    if (err?.name === "ValidationError") {
        return sendProblem(
            res,
            StatusCodes.UNPROCESSABLE_ENTITY,
            "Unprocessable Content",
            validationDetail,
            formatMongooseErrors(err)
        );
    }

    if (err?.name === "CastError") {
        return sendProblem(
            res,
            StatusCodes.BAD_REQUEST,
            "Bad Request",
            "Niepoprawny format identyfikatora."
        );
    }

    if (err?.code === 11000) {
        return sendProblem(
            res,
            StatusCodes.CONFLICT,
            "Conflict",
            "Zasób już istnieje (naruszenie unikalności)."
        );
    }

    console.error(err);
    return sendProblem(
        res,
        StatusCodes.INTERNAL_SERVER_ERROR,
        "Internal Server Error",
        "Wystąpił nieoczekiwany błąd serwera."
    );
}