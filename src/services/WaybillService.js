import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const WaybillService = {
    async getActual() {
        const response = await HTTP.get("/api/waybills", getHeaders());
        return response.data;
    },
    async release(carId, driverId, routeId) {
        const response = await HTTP.post("/api/waybills", {carId, driverId, routeId}, getHeaders());
        return response.data;
    },
    async close(id) {
        const response = await HTTP.patch("/api/waybills/close/" + id, {}, getHeaders());
        return response.data;
    }
};
