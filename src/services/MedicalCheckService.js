import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const MedicalCheckService = {
    getDriversStatus,
    save
}

async function getDriversStatus(){
    return await HTTP.get("/api/medical-checks", getHeaders()).then(response => {
        return response.data;
    }).catch(error => {
        console.log(error.response);
        return [];
    });
}

async function save(driverId, admitted){
    return await HTTP.post("/api/medical-checks", {driverId: driverId, admitted: admitted}, getHeaders()).then(response => {
        return response;
    }).catch(error => {
        return error.response;
    });
}
