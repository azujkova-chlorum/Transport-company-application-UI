import axios from "axios";
import {SERVER_URL} from "@/utils/Properties";
import {LocalStorageManager} from "@/utils/LocalStorageManager";
import router from "@/utils/Router";

const HTTP = axios.create({baseURL: SERVER_URL, timeout: 12000});
let refreshRequest;

HTTP.interceptors.response.use(response => response, async error => {
    const request = error.config;
    if (error.response?.status !== 401 || !request || request.url.startsWith("/api/auth/")) {
        throw error;
    }

    const user = LocalStorageManager.getUser();
    if (user?.refreshToken && !request.retriedAfterRefresh) {
        request.retriedAfterRefresh = true;
        if (!refreshRequest) {
            refreshRequest = HTTP.post("/api/auth/refresh", {refreshToken: user.refreshToken})
                .then(({data}) => {
                    if (LocalStorageManager.getUser()?.refreshToken !== user.refreshToken) {
                        throw new Error("Сессия была изменена");
                    }
                    LocalStorageManager.setToken(data.token);
                    return data.token;
                })
                .finally(() => { refreshRequest = null; });
        }
        let token;
        try {
            token = await refreshRequest;
        } catch {
            if (LocalStorageManager.getUser()?.refreshToken === user.refreshToken) {
                LocalStorageManager.removeUser();
                router.push("/login");
            }
            throw error;
        }
        request.headers = {...request.headers, Authorization: "Bearer " + token};
        return HTTP.request(request);
    }

    LocalStorageManager.removeUser();
    router.push("/login");
    throw error;
});

export default HTTP;
