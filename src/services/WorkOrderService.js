import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const WorkOrderService = {
    getActual,
    create,
    changeStatus
}

async function getActual(){
    return await HTTP.get("/api/work-orders", getHeaders()).then(response => {
        return response.data;
    }).catch(error => {
        console.log(error.response);
        return [];
    });
}

async function create(carId, description){
    return await HTTP.post("/api/work-orders", {carId: carId, description: description}, getHeaders()).then(response => {
        return response;
    }).catch(error => {
        return error.response;
    });
}

async function changeStatus(id, status){
    return await HTTP.patch('/api/work-orders/' + id, {status: status}, getHeaders()).then(response => {
        return response;
    }).catch(error => {
        return error.response;
    });
}
