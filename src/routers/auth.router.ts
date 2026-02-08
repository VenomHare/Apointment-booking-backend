import { Router } from "express";
import jwt from 'jsonwebtoken'
import { sendErrorResponse, sendSuccessResponse } from "../lib/response";
import { LoginRequest, RegisterRequest } from "../lib/zod-schemas";
import { prisma } from "../lib/primsa";
import bcrypt from 'bcrypt'
const authRouter = Router();

authRouter.post("/register", async (req, res) => {
    try {
        const { data, success } = RegisterRequest.safeParse(req.body);
        if (!success) {
            sendErrorResponse(res, "Invalid input (Zod)", 400);
            return
        }

        const existingUser = await prisma.users.findFirst({
            where: {
                email: data.email
            }
        });

        if (existingUser) {
            sendErrorResponse(res, "Email already exists", 409);
            return;
        }

        const hashedPass = bcrypt.hashSync(data.password, 10);

        const userData = await prisma.users.create({
            data: {
                ...data,
                passwordHash: hashedPass
            },
            select: {
                id: true
            }
        });
        sendSuccessResponse(res, {
            "message": `User created Successfully with id ${userData.id}`
        }, 201);
        return
    }
    catch (err) {
        console.log(err);
        sendErrorResponse(res, "Internal server error");
        return;
    }
})

authRouter.post("/login", async (req, res) => {
    try {
        const { data, success } = LoginRequest.safeParse(req.body);
        if (!success) {
            sendErrorResponse(res, "Invalid input", 400);
            return
        }

        const existingUser = await prisma.users.findFirst({
            where: {
                email: data.email
            }
        });
        if (!existingUser) {
            sendErrorResponse(res, "Invalid credentials", 401);
            return;
        }
        const isPasswordCorrect = bcrypt.compareSync(data.password, existingUser.passwordHash);
        if (!isPasswordCorrect) {
            sendErrorResponse(res, "Invalid credentials", 401);
            return;
        }

        const JWT_SECRET = process.env.JWT_SECRET!;
        const token = jwt.sign({
            id: existingUser.id,
            role: existingUser.role
        }, JWT_SECRET);

        sendSuccessResponse(res, {
            token
        })
    }
    catch (err) {
        console.log(err);
        sendErrorResponse(res, "Internal server error");
        return;
    }
})

export default authRouter