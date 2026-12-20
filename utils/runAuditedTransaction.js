
const db = require('../db/models');
import { logActivity } from './logActivity'

// מנהל טרנזקציית Sequelize עבור פונקציית עבודה (fn): שומר את השינויים ב-commit אם הכל הצליח,
// ומבטל אותם ב-rollback (רק אם הטרנזקציה עדיין לא הסתיימה) במקרה של שגיאה.
export async function withTransaction(fn, buildLog) {
    const t = await db.sequelize.transaction();
    try {
        const result = await fn(t);

        //תיעוד הפעילות
        if (buildLog) {
            const logPayload = buildLog(result, t);//הפעולה השניה
            await logActivity({ ...logPayload, transaction: t });
        }



        await t.commit();
        return result;
    } catch (err) {
        if (!t.finished) {
            await t.rollback();
        }
        throw err;
    }
}

