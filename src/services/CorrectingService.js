import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const CorrectingService = {
    async getCorrectingData() {
        const response = await HTTP.get("/api/correcting", getHeaders());
        return response.data;
    },
    async updateCorrectingData(correctingData) {
        const response = await HTTP.post("/api/correcting", correctingData, getHeaders());
        return response.data;
    }
};
