import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const WaybillService = {
    getActual,
    release,
    close
}

async function getActual(){
    return await HTTP.get("/api/waybills", getHeaders()).then(response => {
        return response.data;
    }).catch(error => {
        console.log(error.response);
        return [];
    });
}

async function release(carId, driverId, routeId){
    return await HTTP.post("/api/waybills", {carId: carId, driverId: driverId, routeId: routeId}, getHeaders()).then(response => {
        return response;
    }).catch(error => {
        return error.response;
    });
}

async function close(id){
    return await HTTP.patch('/api/waybills/close/' + id, {}, getHeaders()).then(response => {
        return response;
    }).catch(error => {
        return error.response;
    });
}
