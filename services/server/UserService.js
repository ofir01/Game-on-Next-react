import { sendMessage } from '../../utils/messages';
import { getResendClient } from '../../utils/messages';
import { createError } from './createError.js';


const db = require('../../db/models');
const { Op } = require('sequelize');


// פונקציית עזר פנימית לפיצול מערך לקבוצות (Batching)
const chunkArray = (array, size) => {
    const chunked = [];
    let index = 0;
    while (index < array.length) {
        chunked.push(array.slice(index, size + index));
        index += size;
    }
    return chunked;
};


//משתמשים
export const UserService = {
    // שליפת כל המשתמשים שהם עם תפקיד,אבל לא מנהל ראשי
    getStaffUsers: async () => {
        return await db.User.findAll({
            where: {
                role: {
                    [Op.notIn]: ['USER', 'ADMIN']
                }
            },
            attributes: ['id', 'name', 'email', 'role', 'createdAt']
        });
    },

    // שליחת הודעות למשתמש יחיד או לכל המשתמשים
    sendMessages: async ({ email, customMessage, type, sendToAll }) => {
        const resend = getResendClient();
        // תרחיש א': שליחה לכולם 
        if (sendToAll) {
            const allUsers = await db.User.findAll({ attributes: ['email'] });

            if (!allUsers || allUsers.length === 0) return { error: 'NO_USERS' };

            const emailsBatch = await Promise.all(
                allUsers.map(user => sendMessage(type, { user, message: customMessage }))
            );

            const batches = chunkArray(emailsBatch, 100);
            const results = await Promise.all(
                batches.map(batch => resend.batch.send(batch))
            );

            return { success: true, count: allUsers.length, details: results };
        }

        // תרחיש ב': שליחה למשתמש יחיד
        const user = await db.User.findOne({ where: { email } });
        if (!user) return { error: 'NOT_FOUND' };

        const emailData = await sendMessage(type, { user, message: customMessage });
        await resend.emails.send(emailData);

        return { success: true };
    },
    // עדכון תפקיד חדש
    updateRole: async (email, newRole, transaction) => {
        // 1. מציאת המשתמש
        const targetUser = await db.User.findOne({ where: { email } });

        if (!targetUser) { createError('User not found', 404); }

        // 2. הגנה על חשבונות מנהל - מניעת שינוי תפקיד ל-ADMIN קיים או שינוי תפקיד של מנהל ראשי
        if (targetUser.role === 'ADMIN' || newRole === 'ADMIN') { createError('forbidden', 400); }

        //3.חסימה כאשר התפקיד כבר קיים
        if (targetUser.role === newRole) { createError('User already has the specified role', 400); }

        // 3. ביצוע העדכון
        targetUser.role = newRole;
        await targetUser.save({ transaction });

        // החזרת אובייקט משתמש נקי ללא מידע רגיש
        return {
            success: true,
            user: {
                id: targetUser.id,
                name: targetUser.name,
                email: targetUser.email,
                role: targetUser.role
            }
        };
    },
    // מחיקת משתמש וקטגוריות מקושרות
   /* delete: async (email, transaction) => {
        //להוסיף תנאי שבודק שהמשתמש אינו אדמין
        const deletedCount = await db.User.destroy({
            where: { email: email },
            transaction
        });
        if (deletedCount === 0) { createError("User not found", 404); }
        return deletedCount > 0;
    },*/
    
    // פונקציה לשליפת משתמש לפי מזהה
    getUserById: async (userId) => {
        if (!userId) return null;
        return await db.User.findByPk(userId) || null;
    },
    // פונקציה לשליפת משתמש לפי כתובת מייל
    getUserByEmail: async (email) => {
        return await db.User.findOne({ where: { email } }) || null;
    }
};