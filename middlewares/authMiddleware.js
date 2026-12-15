import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import { sendProblem } from "../utils/problemDetails.js";

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return sendProblem(
      res,
      StatusCodes.UNAUTHORIZED,
      "Unauthorized",
      "Brak poprawnego nagłówka Authorization w formacie Bearer {token}."
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return sendProblem(
      res,
      StatusCodes.UNAUTHORIZED,
      "Unauthorized",
      "Token uwierzytelniający jest pusty."
    );
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: payload.sub,
      login: payload.login,
      role: payload.role,
    };
    return next();
  } catch {
    return sendProblem(
      res,
      StatusCodes.UNAUTHORIZED,
      "Unauthorized",
      "Token JWT jest nieprawidłowy lub wygasł."
    );
  }
}

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendProblem(
        res,
        StatusCodes.UNAUTHORIZED,
        "Unauthorized",
        "Użytkownik nie jest uwierzytelniony."
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendProblem(
        res,
        StatusCodes.FORBIDDEN,
        "Forbidden",
        "Brak uprawnień do wykonania tej operacji."
      );
    }

    return next();
  };
}