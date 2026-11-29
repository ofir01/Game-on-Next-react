const db = require('../db/models');
import { getUserId } from './verification.js';

// פונקציה לרישום פעילות משתמש
export const logActivity = async ({ req, action, targetType, targetId, transaction }) => {
    try {
        // חילוץ ה-IP של המשתמש מהבקשה
        let ip = req.headers.get('x-forwarded-for') || req.ip || "unknown";
        if (ip.includes(',')) {
            ip = ip.split(',')[0].trim();
        }


        const userId = await getUserId(req);
        if (!userId) {
            return `[AuditLog] Action ${action} performed by unauthenticated user/guest.`;
        }
        await db.ActivityLog.create(
            {
                userId,
                action,
                targetType,
                targetId: String(targetId),
                ipAddress: ip,
            },
            transaction ? { transaction } : undefined
        );

        return null; // הכל תקין
    } catch (error) {
        // מחזיר שגיאה כדי שהטרנזקציה (אם קיימת) תדע לבצע rollback
        return "Critical: Failed to write audit log: " + error.message;
    }
};