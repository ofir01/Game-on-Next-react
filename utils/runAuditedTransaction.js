const db = require('../db/models');

// מנהל טרנזקציית Sequelize עבור פונקציית עבודה (fn): שומר את השינויים ב-commit אם הכל הצליח,
// ומבטל אותם ב-rollback (רק אם הטרנזקציה עדיין לא הסתיימה) במקרה של שגיאה.
export async function withTransaction(fn) {
    const t = await db.sequelize.transaction();
    try {
        const result = await fn(t);
        await t.commit();
        return result;
    } catch (err) {
        if (!t.finished) {
            await t.rollback();
        }
        throw err;
    }
}