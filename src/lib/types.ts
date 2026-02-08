import type { Request } from "express";
import type { ServiceType, UserRole } from '../generated/prisma/client'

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
export interface Availability {
    dayOfWeek: number;
    startTime: Date;
    endTime: Date;
    id: string;
    serviceId: string;
}
export interface Service {
    type: ServiceType;
    name: string;
    durationMinutes: number;
    id: string;
    createdAt: Date;
    providerId: string;
}

export type ServiceWithAvailability = Service & {
    availability: Availability[]
} 