import type { Request } from "express";
import type { UserRole } from '../generated/prisma/client'

export interface AuthRequest extends Request {
    userId?: string
    role?: UserRole
}

export interface JwtPayload {
    id: string
    role: UserRole
}

export interface Slot {
    id: string,
    startTime: string,
    endTime: string
}