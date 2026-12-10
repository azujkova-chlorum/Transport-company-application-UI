import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const WorkOrderService = {
    async getActual() {
        const response = await HTTP.get("/api/work-orders", getHeaders());
        return response.data;
    },
    async create(carId, description) {
        const response = await HTTP.post("/api/work-orders", {carId, description}, getHeaders());
        return response.data;
    },
    async changeStatus(id, status) {
        const response = await HTTP.patch("/api/work-orders/" + id, {status}, getHeaders());
        return response.data;
    }
};
