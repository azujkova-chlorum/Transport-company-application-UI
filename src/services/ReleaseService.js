import HTTP from "@/utils/HTTP";
import {getHeaders} from "@/utils/AuthHeader";

export const ReleaseService = {
    getBoard,
    getRoutes
}

async function getBoard(){
    return await HTTP.get("/api/release/board", getHeaders()).then(response => {
        return response.data;
    }).catch(error => {
        console.log(error.response);
        return [];
    });
}

async function getRoutes(){
    return await HTTP.get("/api/release/routes", getHeaders()).then(response => {
        return response.data;
    }).catch(error => {
        console.log(error.response);
        return [];
    });
}
