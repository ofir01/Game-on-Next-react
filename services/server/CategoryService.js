const db = require('../../db/models');

import { createError } from './createError.js'

export const CategoryService = {
    // GET_ALL + SEARCH 
    getAll: async (query) => {
        const where = query
            ? { name: { [db.Sequelize.Op.like]: `%${query}%` } }
            : {};

        return await db.Category.findAll({
            attributes: ['id', 'name'],
            where,
            order: [['name', 'ASC']],
        });
    },

    // CREATE
    create: async (name, transaction) => {
        const normalized = name.trim().toLowerCase();

        //בדיקה אם כבר קיים אצל מישהו אחר שם כזה
        const existing = await db.Category.findOne({
            where: db.Sequelize.where(
                db.Sequelize.fn('LOWER', db.Sequelize.col('name')),
                normalized
            ),
            transaction
        });
        if (existing) { createError('The category already exists', 409); }

        const data = await db.Category.create(
            { name: name.trim() },
            { transaction }
        );
        return data;
    },

    // UPDATE
    update: async (id, name, transaction) => {
        const normalized = name.trim().toLowerCase();

        // בדיקה אם שם כבר קיים אצל מישהו אחר, ומחריגים את השם עצמו לפי ה ID
        const existing = await db.Category.findOne({
            where: db.Sequelize.and(
                db.Sequelize.where(
                    db.Sequelize.fn('LOWER', db.Sequelize.col('name')),
                    normalized
                ),
                {
                    id: { [db.Sequelize.Op.ne]: id }
                }
            ),
            transaction
        },);

        if (existing) { createError('The category already exists', 409); }

        const [updatedRows] = await db.Category.update(
            { name: name.trim() },
            {
                where: { id },
                transaction
            },
        );

        if (updatedRows === 0) { createError('Failed to update category', 404); }

        return updatedRows > 0;//האם עודכן בהצלחה
    },

    // DELETE
    delete: async (id, transaction) => {
        const deletedCount = await db.Category.destroy({
            where: { id },
            transaction
        });

        if (deletedCount === 0) { createError('Category not found', 404); }

        return deletedCount > 0;
    },
};