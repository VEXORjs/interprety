import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import { User } from "../models/User.js";
import { handleError, sendProblem } from "../utils/problemDetails.js";

export const authController = {
    async login(req, res) {
        try {
            const { login, password } = req.body ?? {};

            if (
                typeof login !== "string" ||
                typeof password !== "string" ||
                !login.trim() ||
                !password
            ) {
                return sendProblem(
                    res,
                    StatusCodes.BAD_REQUEST,
                    "Bad Request",
                    "Podaj login oraz hasło."
                );
            }

            const user = await User.findOne({ login: login.trim() });
            const isPasswordValid = user
                ? await bcrypt.compare(password, user.password)
                : false;

            if (!user || !isPasswordValid) {
                return sendProblem(
                    res,
                    StatusCodes.UNAUTHORIZED,
                    "Unauthorized",
                    "Nieprawidłowy login lub hasło."
                );
            }

            const token = jwt.sign(
                {
                    sub: String(user._id),
                    login: user.login,
                    role: user.role,
                },
                process.env.JWT_SECRET,
                { expiresIn: "24h" }
            );

            return res.status(StatusCodes.OK).json({ token });
        } catch (err) {
            return handleError(res, err);
        }
    },
};