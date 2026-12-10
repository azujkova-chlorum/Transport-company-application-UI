import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const FinancialReportService = {
    async getFinancialReportData() {
        const response = await HTTP.get("/api/financial-report/data", getHeaders());
        return response.data;
    },
    async updateFinancialReportData(reportData) {
        const response = await HTTP.put("/api/financial-report/data", reportData, getHeaders());
        return response.data;
    },
    async getFinancialReport() {
        const response = await HTTP.get("/api/financial-report", getHeaders());
        return response.data;
    }
};
