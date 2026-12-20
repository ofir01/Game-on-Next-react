
//פעולה לזריקת שגיאה מסודרת
export function createError(message, status = 404) {
    const error = new Error(message);
    error.status = status;
    throw error;
}