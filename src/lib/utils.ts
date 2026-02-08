import type { ServiceWithAvailability, Slot } from "./types";

export const buildSlots = (date: string, serviceWithAvailability: ServiceWithAvailability) => {
    const requestedDate = new Date(date);
    const slots: Slot[] = [];
    serviceWithAvailability.availability.forEach(a => {
        if (requestedDate.getDay() == a.dayOfWeek) {
            const startTime = new Date(a.startTime);
            while (startTime < a.endTime) {
                const start = `${startTime.getHours()}:${startTime.getMinutes()}`;
                startTime.setTime(startTime.getTime() + serviceWithAvailability.durationMinutes * 60 * 1000);
                const slot = {
                    startTime: start,
                    endTime: `${startTime.getHours()}:${startTime.getMinutes()}`,
                    id: `${serviceWithAvailability.id}_${date}_${start}`
                }
                slots.push(slot);
            }
        }
    })
    return slots;
}