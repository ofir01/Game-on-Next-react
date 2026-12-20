import { api } from '../../lib/api-client';

export const WarningService = {
    // הורדת אזהרה של משתמש
    removeWarning: (Email) => api.put(`/api/admin/warning/${Email}`),
};