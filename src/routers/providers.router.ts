import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import type { AuthRequest } from "../lib/types";
import { sendErrorResponse, sendSuccessResponse } from "../lib/response";
import { DateValidator } from "../lib/zod-schemas";
import { prisma } from "../lib/primsa";
import { endsWith } from "zod";

const providersRouter = Router();
providersRouter.get("/me/schedule", authMiddleware, roleMiddleware("SERVICE_PROVIDER"), async (req: AuthRequest, res) => {
    try {
        const { success, data: date } = DateValidator.safeParse(req.params.date);
        if (!success) {
            sendErrorResponse(res, "Invalid input or time format", 400);
            return;
        }

        const servicesOwned = await prisma.service.findMany({
            where: {
                providerId: req.userId!
            }
        });

        const schedule = [];
        for (let i = 0; i < servicesOwned.length; i++) {
            const service = servicesOwned[i]!
            const appointmentsData = await prisma.appointment.findMany({
                where: {
                    status: "BOOKED",
                    serviceId: service.id,
                    date: date
                },
                include: {
                    User: true
                }
            });
            schedule.push({
                serviceId: service.id,
                serviceName: service.name,
                appointments: appointmentsData.map((a) => ({
                    appointmentId: a.id,
                    userName: a.User.name,
                    startTime: a.startTime,
                    endTime: a.endTime,
                    status: a.status
                }))
            })
        }

        sendSuccessResponse(res, {
            date,   
            services: schedule
        })
        return
    }
    catch (err) {
        console.log(err);
        sendErrorResponse(res, "Internal server error");
        return;
    }
})
export default providersRouter;