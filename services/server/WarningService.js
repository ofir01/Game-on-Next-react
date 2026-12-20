
const db = require('../../db/models');
import { createError } from './createError.js';

const countBanned = 3; // מספר האזהרות שמוביל לחסימה

export const WarningService = {
   //שליפת האזהרות
    getWarningCount: async (userId, transaction) => {
        const warningCount = await db.Warning.count({
            where: { userId },
            ...(transaction ? { transaction } : {}),
        });

        return warningCount;
    },

    // יצירת אזהרה חדשה
    create: async ({ userId, adminId, reason }, transaction) => {

        let userBanned = false;
        // 2. ספירת סך האזהרות שיש למשתמש הזה כעת
        const warningCount = await WarningService.getWarningCount(userId);

        if (warningCount <= countBanned) {
            // 1. יצירת האזהרה במסד הנתונים
            await db.Warning.create({
                userId,   // המשתמש שכתב את התגובה
                adminId,  // האדמין שמחוקק את האזהרה
                reason    // הסיבה שהוזנה בחלון הקופץ
            },
                transaction
            );

            // 3. חסימת המשתמש אם הגיע ל-3 אזהרות 
            if ((warningCount + 1) === countBanned) {
                await db.User.update(
                    { isBanned: true },
                    {
                        where: { id: userId },
                        transaction,
                    }
                );
                userBanned = true;
            }
            return { userBanned, warningCount: warningCount + 1 };
        }
        return ({ massge: 'User has already reached the maximum number of warnings and is banned', alreadyMaxWarnings: true })
    },

    //מורידה אזהרה אחת, ומשחררת חסימה של משתמש
    removeWarning: async (email, transaction) => {

        // 1.שליפת המשתמש ונעילת הבקשה- שלא ילחץ פעמיים
        const user = await db.User.findOne({
            where: { email },
            transaction,
            lock: transaction.LOCK.UPDATE,
        });

        // 2. בדיקה שהמשתמש קיים
        if (!user) { createError('USER NOT FOUND', 404); }


        // 3. ספירת סך האזהרות שיש למשתמש הזה כעת
        const warningCount = await WarningService.getWarningCount(user.id, transaction);

        // 4. אין אזהרות, כדי שלא נרד מתחת ל-0
        if (warningCount === 0) {
            createError('NO WARNINGS FOUND', 404);
        }

        // 5. פתיחת החסימה למשתמש חסום
        if (user.isBanned) {
            await user.update(
                { isBanned: false },
                { transaction }
            );
        }

        //הורדת אזהרה אחת מהטבלה של האזהרות

        // 6. שליפת האזהרה האחרונה
        const warning = await db.Warning.findOne({
            where: { userId: user.id },
            order: [
                ['createdAt', 'DESC'],
                ['id', 'DESC'],
            ],
            transaction,
        });

        // 7. Soft delete the latest warning
        await warning.destroy({ transaction });

        return {
            success: true,
            removedWarningId: warning.id,
            remainingWarnings: warningCount - 1,
        };

    },


};


