import z from "zod";
import { ServiceType, UserRole } from "../generated/prisma/enums";

export const RegisterRequest = z.object({
    name: z.string(),
    email: z.email(),
    password: z.string(),
    role: z.enum(UserRole)
}).strict()


export const LoginRequest = z.object({
    email: z.email(),
    password: z.string(),
}).strict();

export const ServiceTypeValidator = z.enum(ServiceType);

export const CreateServiceRequest = z.object({
    name: z.string(),
    type: ServiceTypeValidator,
    durationMinutes: z.number().min(30).max(120).refine((n) => n % 30 == 0)
}).strict();

export const SetServiceAvailabilityRequest = z.object({
    dayOfWeek: z.number().min(0).max(6),
    startTime: z.iso.time(),
    endTime: z.iso.time()
}).strict();

export const DateValidator = z.iso.date();