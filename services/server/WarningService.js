
const db = require('../../db/models');

export const WarningService = {
    // שליפת תגובות עם פגינציה, סטטיסטיקות ופילטרים
    getWarningCount: async (userId) => {
        const warningCount = await db.Warning.count({
            where: { userId }
        });
        return warningCount;
    },

    // יצירת אזהרה חדשה
    create: async ({ userId, adminId, reason }, transaction) => {

        const countBanned = 3; // מספר האזהרות שמוביל לחסימה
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
                transaction ? { transaction } : undefined
            );

            // 3. חסימת המשתמש אם הגיע ל-3 אזהרות 
            if ((warningCount + 1) === countBanned) {
                await db.User.update(
                    { isBanned: true },
                    {
                        where: { id: userId },
                        ...(transaction ? { transaction } : {}),
                    }
                );
                userBanned = true;
            }
            return { userBanned, warningCount: warningCount + 1 };
        }
        return ({ massge: 'User has already reached the maximum number of warnings and is banned', alreadyMaxWarnings: true })
    },

};


