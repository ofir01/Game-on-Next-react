const db = require('../../db/models');
import { createError } from './createError.js';

export const NewsService = {
    // הוספת ידיעה חדשה
    create: async (newsData, transaction) => {
        return await db.News.create({
            title: newsData.title,
            excerpt: newsData.excerpt,
            category: newsData.category || 'Update', // עם גיבוי לערך ברירת מחדל
            image: newsData.image || null,
            isHot: newsData.isHot || false
        }, { transaction });
    },

    // שליפת רשימת הידיעות עם תמיכה בדף וגבול פריטים
    get: async ({ page = 1, limit = 5 }) => {
        const offset = (page - 1) * limit;
        const { count, rows } = await db.News.findAndCountAll({
            order: [['createdAt', 'DESC']],
            limit: limit,
            offset: offset,
            raw: true,
        });
    
        return {
            news: rows,
            pagination: {
                currentPage: page,
                totalItems: count,
                totalPages: Math.ceil(count / limit)
            }
        };
    },

    // עדכון ידיעה קיימת
    update: async (id, updateData, transaction) => {
        //  מסנן את הנתונים כדי לוודא שמעדכנים רק שדות קיימים
        const safeData = {
            title: updateData.title,
            excerpt: updateData.excerpt,
            category: updateData.category,
            image: updateData.image,
            isHot: updateData.isHot
        };

        // מחיקת שדות undefined כדי שה-ORM לא ינסה לדרוס אותם סתם
        Object.keys(safeData).forEach(key => safeData[key] === undefined && delete safeData[key]);

        const [updatedRows] = await db.News.update(safeData, {
            where: { id },
            transaction
        });

        if (updatedRows === 0) { createError('Failed to update News', 404); }

        return updatedRows;
    },

    // מחיקת ידיעה מהמערכת לפי מזהה (נשאר ללא שינוי)
    delete: async (id, transaction) => {
        const deletedCount = await db.News.destroy({
            where: { id },
            transaction
        });

        if (deletedCount === 0) { createError('News not found', 404); }

        return deletedCount > 0;
    },

    //שליפה בודדת של כתבה
    getBySlug: async (id) => {
        return await db.News.findOne({
            where: {
                id: id
            },
            raw: true
        });
    },
};