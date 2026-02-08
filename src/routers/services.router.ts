import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { sendErrorResponse, sendSuccessResponse } from "../lib/response";
import { CreateServiceRequest, DateValidator, ServiceTypeValidator, SetServiceAvailabilityRequest } from "../lib/zod-schemas";
import { prisma } from "../lib/primsa";
import type { AuthRequest, Slot } from "../lib/types";
import z from "zod";
import { ServiceType } from "../generated/prisma/enums";

const servicesRouter = Router();

servicesRouter.post("/", authMiddleware, roleMiddleware("SERVICE_PROVIDER"), async (req: AuthRequest, res) => {
    try {
        const { data, success } = CreateServiceRequest.safeParse(req.body);
        if (!success) {
            sendErrorResponse(res, "Invalid input", 400);
            return
        }

        const serviceData = await prisma.service.create({
            data: {
                ...data,
                providerId: req.userId!
            }
        });

        sendSuccessResponse(res, {
            "id": serviceData.id,
            "name": serviceData.name,
            "type": serviceData.type,
            "durationMinutes": serviceData.durationMinutes
        }, 201);
    }
    catch (err) {
        console.log(err);
        sendErrorResponse(res, "Internal server error");
        return;
    }
})


servicesRouter.post("/:serviceId/availability", authMiddleware, roleMiddleware("SERVICE_PROVIDER"), async (req: AuthRequest, res) => {
    try {
        const serviceId = req.params.serviceId as string;
        const { data, success } = SetServiceAvailabilityRequest.safeParse(req.body);
        if (!success) {
            sendErrorResponse(res, "Invalid input or time format", 400);
            return
        }

        const serviceData = await prisma.service.findUnique({
            where: {
                id: serviceId
            }
        })
        if (!serviceData) {
            sendErrorResponse(res, "Service not found", 404);
            return
        }

        if (serviceData.providerId !== req.userId!) {
            sendErrorResponse(res, "Service does not belong to provider", 403);
            return
        }

        const existingOverlap = await prisma.availability.findFirst({
            where: {
                serviceId,
                dayOfWeek: data.dayOfWeek,
                startTime: {
                    lt: data.endTime
                },
                endTime: {
                    gt: data.startTime
                }
            }
        });
        if (existingOverlap) {
            sendErrorResponse(res, "Overlapping availability", 409);
            return;
        }

        const availabilityData = await prisma.availability.create({
            data: {
                ...data,
                serviceId: serviceId
            },
            select: {
                id: true
            }
        })
        sendSuccessResponse(res, { message: "Availability Created", id: availabilityData.id }, 201);
        return
    }
    catch (err) {
        console.log(err);
        sendErrorResponse(res, "Internal server error");
        return;
    }
})

servicesRouter.get("/", async (req, res) => {
    try {
        const type = req.query.type as string;
        if (type) {
            const { success } = ServiceTypeValidator.safeParse(type)
            if (!success) {
                sendErrorResponse(res, "Invalid service type", 400);
                return
            }
        }

        const serviceData = await prisma.service.findMany({
            where: {
                type: type as ServiceType
            },
            include: {
                Provider: true
            }
        });

        const response = serviceData.map((serv) => ({
            id: serv.id,
            name: serv.name,
            type: serv.type,
            durationMinutes: serv.durationMinutes,
            providerName: serv.Provider.name
        }));
        sendSuccessResponse(res, response);
        return
    }
    catch (err) {
        console.log(err);
        sendErrorResponse(res, "Internal server error");
        return;
    }
})
servicesRouter.get("/:serviceId/slots?date=YYYY-MM-DD", async (req, res) => {
    try {
        const serviceId = req.params.serviceId;
        const date = req.query.date as string;
        const { success, data } = DateValidator.safeParse(date);
        if (!success) {
            sendErrorResponse(res, "Invalid date or format", 400);
            return
        }

        const serviceData = await prisma.service.findUnique({ where: { id: serviceId } });
        if (!serviceData) {
            sendErrorResponse(res, "Service Not Found", 404);
            return;
        }

        const serviceAvailability = await prisma.availability.findMany({
            where: {
                serviceId: serviceData.id
            }
        })
        const requestedDate = new Date(data);
        const slots : Slot[] = [];
        serviceAvailability.forEach(a => {
            if (requestedDate.getDay() == a.dayOfWeek) {
                const startTime = new Date(a.startTime);
                while (startTime < a.endTime) {
                    const start = `${startTime.getHours()}:${startTime.getMinutes()}`;
                    startTime.setTime(startTime.getTime() + serviceData.durationMinutes * 60 * 1000);
                    const slot = {
                        startTime: start,
                        endTime: `${startTime.getHours()}:${startTime.getMinutes()}`,
                        id: `${serviceId}_${data}_${start}`
                    }
                    slots.push(slot);
                }
            }
        })

        sendSuccessResponse(res, {
            serviceId,
            date: data,
            slots
        })
    }
    catch (err) {
        console.log(err);
        sendErrorResponse(res, "Internal server error");
        return;
    }
})

export default servicesRouter;