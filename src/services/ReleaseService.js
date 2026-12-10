import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const ReleaseService = {
    async getBoard() {
        const response = await HTTP.get("/api/release/board", getHeaders());
        return response.data;
    },
    async getRoutes() {
        const response = await HTTP.get("/api/release/routes", getHeaders());
        return response.data;
    }
};
