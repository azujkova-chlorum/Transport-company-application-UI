import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const InspectionService = {
    async getCheckItems() {
        const response = await HTTP.get("/api/inspections/check-items", getHeaders());
        return response.data;
    },
    async getCars() {
        const response = await HTTP.get("/api/inspections/cars", getHeaders());
        return response.data;
    },
    async inspect(request) {
        const response = await HTTP.post("/api/inspections", request, getHeaders());
        return response.data;
    }
};
