import e, { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import type { AuthRequest } from "../lib/types";
import { sendErrorResponse, sendSuccessResponse } from "../lib/response";
import { BookAppointmentRequest } from "../lib/zod-schemas";
import { prisma } from "../lib/primsa";
import { buildSlots } from "../lib/utils";

const appointmentsRouter = Router()

appointmentsRouter.post("/", authMiddleware, roleMiddleware("USER"), async (req: AuthRequest, res) => {
    try {
        const { success, data } = BookAppointmentRequest.safeParse(req.body);
        if (!success) {
            sendErrorResponse(res, "Invalid slotId or time", 400);
            return
        }
        const [serviceId, date, startTime] = data.slotId.split("_");
        await prisma.$transaction(async (tx) => {
            const serviceData = await tx.service.findUnique({
                where: {
                    id: serviceId
                },
                include: {
                    availability: true
                }
            })
            if (!serviceData) {
                sendErrorResponse(res, "Service Not Found", 404);
                return;
            }

            let isDateValid = false;
            const requestDate = new Date(date!);
            serviceData.availability.forEach(a => {
                if (a.dayOfWeek == requestDate.getDay()) {
                    isDateValid = true;
                }
            })
            if (!isDateValid) {
                sendErrorResponse(res, "Invalid slotId or time", 400);
                return
            }

            const bookedSlot = await tx.appointment.findFirst({
                where: {
                    slotId: data.slotId,
                    status: "BOOKED"
                }
            });
            const endTime = new Date(startTime!);
            endTime.setTime(endTime.getTime() + serviceData.durationMinutes * 60 * 1000);

            const overlapingSlot = await tx.appointment.findFirst({
                where: {
                    date: date!,
                    status: "BOOKED",
                    startTime: {
                        lt: endTime
                    },
                    endTime: {
                        gt: startTime
                    }
                }
            })

            if (bookedSlot || overlapingSlot) {
                sendErrorResponse(res, "Slot already booked", 409);
                return;
            }

            await tx.appointment.create({
                data: {
                    userId: req.userId!,
                    serviceId: serviceData.id,
                    date: date!,
                    startTime: startTime!,
                    endTime: `${endTime.getHours()}:${endTime.getMinutes()}`,
                    slotId: data.slotId,
                    status: "BOOKED"
                }
            })

        })
    }
    catch (err) {
        console.log(err);
        sendErrorResponse(res, "Internal server error");
        return;
    }
})

appointmentsRouter.get("/me", authMiddleware, roleMiddleware("USER"), async (req: AuthRequest, res) => {
    try {
        const now = new Date();
        const today = `${now.getFullYear()}-${now.getDate().toString().padStart(2, "0")}-${(now.getMonth()+1).toString().padStart(2, "0")}`
        const appointmetnsData = await prisma.appointment.findMany({
            where: {
                userId: req.userId!,
                date: {
                    gte: today
                }
            },
            include: {
                Service: true
            }
        });

        const appointments = appointmetnsData.map(ap => ({
            serviceName: ap.Service.name,
            type: ap.Service.type,
            date: ap.date,
            startTime: ap.startTime,
            endTime: ap.endTime,
            status: ap.status
        }));

        sendSuccessResponse(res, appointments);
    }
    catch (err) {
        console.log(err);
        sendErrorResponse(res, "Internal server error");
        return;
    }
})

export default appointmentsRouter;