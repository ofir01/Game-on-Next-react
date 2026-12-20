const db = require('../db/models');
import { getUserId } from './verification.js';

export const logActivity = async ({ req, action, targetType, targetId, transaction }) => {
    try {
        let ip = req.headers.get('x-forwarded-for') || req.ip || 'unknown';
        if (ip.includes(',')) {
            ip = ip.split(',')[0].trim();
        }

        const userId = await getUserId(req);
        if (!userId) {
            const err = new Error('User not authenticated. Cannot log activity.');
            err.status = 401;
            throw err;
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

        return { success: true };
    } catch (error) {
        const err = new Error(`Failed to log activity: ${error.message}`);
        err.status = error.status || 500;
        throw err;
    }
};