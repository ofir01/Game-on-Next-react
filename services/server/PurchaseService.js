const db = require('../../db/models');
import { Op } from 'sequelize';
import { fetchPaginatedGames } from './gameQueries';
import { createError } from './createError.js';

export const PurchaseService = {
    // יצירת רכישה חדשה
    // ב-PurchaseService.create — מוגן גם על ידי UNIQUE על transactionId ב-DB
    // PurchaseService.create
    create: async ({ userId, gameId, pricePaid, transactionId, status }) => {
        try {
            const record = await db.Purchases.create({
                userId,
                gameId,
                pricePaid,
                transactionId,
                status,
            });

            return { record, created: true };
        } catch (err) {
            //הגנה בשביל שני בקשות בו זמני, כאשר מוגדרת העמודה בטבלה כמיוחדת UNIQUE
            if (err.name === 'SequelizeUniqueConstraintError') {      
                //נשלוף
                const existing = await db.Purchases.findOne({
                    where: {
                        userId, gameId, status: ['pending', 'completed'],
                    },
                });
                return { record: existing, created: false };
            }
            throw err;
        }
    },
    // שליפת רכישה לפי ID
    getById: async (purchaseId) => {
        return await db.Purchases.findByPk(purchaseId);
    },

    // עדכון פרטי תשלום ברשומת Pending קיימת
    updatePendingPayment: async (purchaseId, transactionId, pricePaid) => {
        return await db.Purchases.update(
            {
                transactionId,
                pricePaid
            },
            {
                where: {
                    id: purchaseId,
                    status: 'pending'
                }
            }
        );
    },

    // השלמת רכישה קיימת
    completePurchase: async (purchaseId, transactionId, pricePaid) => {
        return await db.Purchases.update(
            {
                status: 'completed',
                transactionId,
                pricePaid
            },
            {
                where: {
                    id: purchaseId,
                    status: 'pending'
                }
            }
        );
    },

    // מחיקת הזמנה בהמתנה כאשר לא נוצר חיוב
    deletePending: async (purchaseId) => {
        return await db.Purchases.destroy({
            where: {
                id: purchaseId,
                status: 'pending',
            },
        });
    },

    // שליפת סטטוס תשלום עבור משחק מסוים למשתמש
    getCompleted: async (userId, gameId) => {
        return await db.Purchases.findOne({
            where: { userId, gameId, status: 'completed' } // רק רכישות שהושלמו
        });
    },

    // שליפת רכישה לפי מזהה עסקה (transactionId)
    getByTransactionId: async (transactionId) => {
        return await db.Purchases.findOne({
            where: { transactionId }
        });
    },

    // שליפת רשימת המשחקים שהמשתמש רכש (הספרייה) עם תמיכה בעמודים
    getPurchased: async (userId, page, limit, offset) => {
        return fetchPaginatedGames({
            queryOptions: {
                include: [{
                    model: db.Purchases,
                    as: 'gamePurchases',
                    where: {
                        userId,
                        status: 'completed' // רק רכישות שהושלמו 
                    },
                    attributes: [],
                    required: true
                }]
            },
            page, limit, offset
        });
    },


    //שליפת כל הרכישות/קבלות עם פילטרים ועמודים (למסך מנהל)
    searchAndGetStats: async ({ page, transactionId, username, gameName, startDate, endDate, limit, offset }) => {
        // 1. בניית תנאי החיפוש (Where Clauses) לטבלת הרכישות
        const purchaseWhere = {};
        if (transactionId) {
            purchaseWhere.transactionId = transactionId;
        }

        // סינון לפי טווח תאריכים
        if (startDate && endDate) {
            purchaseWhere.createdAt = { [Op.between]: [startDate, endDate] };
        } else if (startDate) {
            purchaseWhere.createdAt = { [Op.gte]: startDate };
        }

        // בניית תנאי חיפוש לטבלת משתמשים
        const userWhere = {};
        if (username) {
            userWhere.name = { [Op.like]: `%${username}%` };
        }

        // בניית תנאי חיפוש לטבלת משחקים
        const gameWhere = {};
        if (gameName) {
            gameWhere.title = { [Op.like]: `%${gameName}%` };
        }

        // ההגדרות של ה-Includes (חיבור טבלאות)
        const includes = [
            {
                model: db.User,
                as: 'user',
                where: Object.keys(userWhere).length ? userWhere : undefined,
                attributes: ['id', 'name']
            },
            {
                model: db.Games,
                as: 'game',
                where: Object.keys(gameWhere).length ? gameWhere : undefined,
                attributes: ['id', 'title']
            }
        ];

        // הרצת השאילתות במקביל לשיפור ביצועים מקסימלי! (Promise.all)
        // שאילתה ראשונה: שליפת הנתונים לעמוד הנוכחי
        const [paginatedData, statsAggregation] = await Promise.all([
            db.Purchases.findAndCountAll({
                where: purchaseWhere,
                include: includes,
                limit,
                offset,
                order: [['createdAt', 'DESC']],
                distinct: true, // חובה ב-Sequelize כשמשתמשים ב-include כדי שה-count לא יזייף

            }),

            // שאילתה שנייה: חישוב סטטיסטיקות על כל התוצאות
            db.Purchases.findAll({
                where: purchaseWhere,
                include: includes.map(inc => ({ ...inc, attributes: [] })), // מסירים שדות מיותרים כי אנחנו רק צריכים את החיבור
                attributes: [
                    'status',
                    [db.sequelize.fn('COUNT', db.sequelize.col('purchases.id')), 'count'],
                    [db.sequelize.fn('SUM', db.sequelize.col('purchases.pricePaid')), 'totalAmount']
                ],
                group: ['purchases.status'],
                raw: true // מחזיר JSON נקי ומהיר
            })
        ]);

        const { rows: purchases, count: totalItems } = paginatedData;

        // 4. עיבוד הנתונים הסטטיסטיים לתבנית נוחה
        const statistics = {
            totalSoldGames: 0,
            totalSoldAmount: 0,
            totalRefundedGames: 0,
            totalRefundedAmount: 0
        };

        statsAggregation.forEach(stat => {
            const count = parseInt(stat.count, 10) || 0;
            const amount = parseFloat(stat.totalAmount) || 0;

            if (stat.status === 'completed') {
                statistics.totalSoldGames += count;//משחקים שנמכרו
                statistics.totalSoldAmount += amount;//סכום שהתקבל על המשחקים שנמכרו
            } else if (stat.status === 'refunded') {
                statistics.totalRefundedGames += count;//משחקים שהוחזרו
                statistics.totalRefundedAmount += amount;//סכום שהוחזר על המשחקים שהוחזרו
            }
        });

        // 5. החזרת התשובה הסופית
        return {
            data: purchases, // רשימת הרכישות של העמוד הנוכחי
            pagination: {
                totalItems,
                totalPages: Math.ceil(totalItems / limit),
                currentPage: page,
                itemsPerPage: limit
            },
            statistics // הסטטיסטיקות המדויקות על פני כל העמודים
        };
    },

    // ביצוע זיכוי רכישה לפי מזהה
    refundPurchase: async (purchaseId, transaction) => {
        const purchase = await db.Purchases.findByPk(purchaseId, {
            transaction,
            lock: transaction.LOCK.UPDATE //משמש להגנה כדי שלא יפעלו שני בקשות ביחד, עד שיסתיים כל הטרנזציה
        });
        //לא קיים
        if (!purchase) {
            throw createError('Purchase not found', 404);
        }
        //כבר קיבל החזר
        if (purchase.status === 'refunded') {
            createError('Purchase has already been refunded', 400);
        }
        //עדיין לא הסתיים הקניה
        if (purchase.status !== 'completed') {
            createError('Only completed purchases can be refunded', 400);
        }

        const [updatedRows] = await db.Purchases.update(
            { status: 'refunded', refundedAt: new Date() },
            {
                where: {
                    id: purchaseId,
                    status: 'completed' // מתעדכן רק אם עדיין בסטטוס completed
                },
                transaction
            }
        );

        if (updatedRows === 0) {
            createError('Purchase has already been refunded', 409);
        }

        return true;
    },


    // שליפת רכישה שנמצאת בתהליך
    getPending: async (userId, gameId) => {
        return await db.Purchases.findOne({
            where: {
                userId,
                gameId,
                status: 'pending'
            }
        });
    },

    // עדכון מזהה PaymentIntent
    updateTransactionId: async (purchaseId, transactionId) => {
        return await db.Purchases.update(
            { transactionId },
            {
                where: {
                    id: purchaseId,
                    status: 'pending'
                }
            }
        );
    },
};
