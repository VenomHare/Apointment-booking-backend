import type { NextFunction, Request, Response } from "express";
import { sendErrorResponse } from "../lib/response";
import jwt from 'jsonwebtoken'
import type { AuthRequest, JwtPayload } from "../lib/types";

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            throw new Error("No auth header");
        }
        const token = authHeader.split(" ")[1];
        if (!token) {
            throw new Error("invalid token");
        }
        const JWT_SECRET = process.env.JWT_SECRET!;
        const data= jwt.verify(token, JWT_SECRET) as JwtPayload;
        req.role = data.role;
        req.userId = data.id;
        next();
    }
    catch(err) {
        sendErrorResponse(res, "Unauthorized", 401);
        return
    }
}