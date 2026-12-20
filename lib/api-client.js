// lib/api-client.js
import { toast } from 'sonner';

async function request(url, method, body = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' },
    };

    if (body) options.body = JSON.stringify(body);

    try {
        const response = await fetch(`${url}`, options);

        // 1. חילוץ המידע מהתגובה (גם אם זו שגיאה)
        const data = await response.json().catch(() => ({}));

        // 2. טיפול בשגיאות 
        if (!response.ok || data.error) {
            throw new Error(data.error);// זריקת השגיאה כדי ש-React Query ידע שהפעולה נכשלה
        }

        if (data.message) toast.success(data.message);// הצגת הודעת הצלחה אם קיימת על ביצוע הפעולה

        // 3. במקרה של 204 No Content
        if (response.status === 204) return true;

        return data;
    } catch (error) {
        console.error(`API Error [${method}] ${url}:`, error.message);
        toast.error(error.message);
        throw error; // חשוב מאוד כדי ש-React Query יזהה כישלון ויפעיל onError
    }
}

export const api = {
    get: (url) => request(url, 'GET'),
    post: (url, body) => request(url, 'POST', body),
    put: (url, body) => request(url, 'PUT', body),
    delete: (url) => request(url, 'DELETE'),
};