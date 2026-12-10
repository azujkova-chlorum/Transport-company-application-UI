import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const MedicalCheckService = {
    async getDriversStatus() {
        const response = await HTTP.get("/api/medical-checks", getHeaders());
        return response.data;
    },
    async save(driverId, admitted) {
        const response = await HTTP.post("/api/medical-checks", {driverId, admitted}, getHeaders());
        return response.data;
    }
};
