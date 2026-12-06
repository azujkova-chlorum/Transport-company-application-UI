import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const InspectionService = {
    getCheckItems,
    getCars,
    inspect
}

async function getCheckItems(){
    return await HTTP.get("/api/inspections/check-items", getHeaders()).then(response => {
        return response.data;
    }).catch(error => {
        console.log(error.response);
        return [];
    });
}

async function getCars(){
    return await HTTP.get("/api/inspections/cars", getHeaders()).then(response => {
        return response.data;
    }).catch(error => {
        console.log(error.response);
        return [];
    });
}

async function inspect(request){
    return await HTTP.post("/api/inspections", request, getHeaders()).then(response => {
        return response;
    }).catch(error => {
        return error.response;
    });
}
