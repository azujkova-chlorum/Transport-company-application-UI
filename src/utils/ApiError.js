export function apiErrorMessage(error, fallback) {
    const response = error.response;
    if (!response) return "Нет связи с сервером. Повторите попытку.";
    if (response.status === 403) return "Недостаточно прав для выполнения операции.";

    const {errors, message} = response.data || {};
    if (Array.isArray(errors)) {
        const details = errors.map(item => item.details || item.message).filter(Boolean);
        if (details.length) return details.join(" · ");
    }
    return response.status < 500 && message ? message : fallback;
}
