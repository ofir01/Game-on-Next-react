
const db = require('../../db/models');
import { Op, Sequelize } from 'sequelize';
import { formatGameCard } from '../../utils/formatGameCard';
import { getFavoriteCountLiteral, getAvgRatingLiteral, getCommonInclude, getHardQuery } from './gameQueries';
import { createError } from './createError.js'

//  עדכון משחק כולל קטגוריות - מחולק לשני שלבים: עדכון בסיסי ואז עדכון הקטגוריות והגלריה
const normalizeDate = (val) => {
    if (!val) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? String(val) : d.toISOString().slice(0, 10);
};

//הוספה/עדכון/מחיקה - של משחק
export const GameService = {
    // יצירת משחק חדש כולל חיבור לקטגוריות - כל התהליך בתוך טרנזקציה
    create: async (gameData, selectedCategories, imagesGallery, transaction) => {

        // 1. יצירת המשחק
        const newGame = await db.Games.create(gameData, { transaction });

        // 2. חיבור הקטגוריות (טבלת מעבר)
        if (Array.isArray(selectedCategories) && selectedCategories.length > 0) {
            await newGame.setCategories(selectedCategories, { transaction });
        }

        // 3. הוספת תמונות חדשות לטבלת game_images
        if (Array.isArray(imagesGallery) && imagesGallery.length > 0) {
            const imageRows = imagesGallery.map(url => ({
                gameId: newGame.id,
                url
            }));

            // שימוש ב-bulkCreate עם אפשרות ignoreDuplicates כדי למנוע שגיאות במידה ויש תמונות כפולות
            await db.GameImages.bulkCreate(imageRows, {
                transaction,
                ignoreDuplicates: true
            });
        }
        return newGame;
    },

    update: async (id, body, transaction) => {
        const { id: _ignoreId, categoryIds, imagesGallery, ...gameData } = body;

        const nextCategoryIds = categoryIds ?? selectedCategoryIds ?? selectedCategories;

        const rawGame = await GameService.getGameWithRelationsById(id, transaction);
        const plainGame = rawGame?.get?.({ plain: true }) || rawGame;

        if (!plainGame) { createError('GAME NOT FOUND', 404); }

        // 1. בדיקת שינוי בשדות המשחק
        const fieldChanged = Object.entries(gameData).some(([key, newValue]) => {
            if (newValue === undefined) return false;
            const oldValue = plainGame[key];

            if ((oldValue === null || oldValue === '') && (newValue === null || newValue === '')) {
                return false;
            }

            if (key === 'price') {
                return Number(oldValue ?? 0) !== Number(newValue);
            }

            if (key === 'releaseDate') {
                return normalizeDate(oldValue) !== normalizeDate(newValue);
            }

            return oldValue !== newValue;
        });

        // 2. בדיקת שינוי בקטגוריות
        let categoryChanged = false;
        if (Array.isArray(nextCategoryIds)) {
            const currentSet = new Set((plainGame.categories || []).map((c) => Number(c.id)));
            const nextSet = new Set(nextCategoryIds.map(Number));

            categoryChanged =
                currentSet.size !== nextSet.size ||
                [...nextSet].some((cid) => !currentSet.has(cid));
        }

        // 3. בדיקת שינוי בתמונות הגלריה (הוספה, הסרה או שינוי סדר/פריטים)
        let imagesChanged = false;
        if (Array.isArray(imagesGallery)) {
            const currentUrls = (plainGame.images || []).map((img) => img.url).sort();
            const nextUrls = [...imagesGallery].sort();

            imagesChanged =
                currentUrls.length !== nextUrls.length ||
                currentUrls.some((val, i) => val !== nextUrls[i]);
        }

        const hasChanges = fieldChanged || categoryChanged || imagesChanged;

        // אין שינויים בכלל -> זריקת שגיאה (מבטל טרנזקציה ולא רושם לוג)
        if (!hasChanges) {
            const err = new Error('No changes detected');
            err.status = 400;
            throw err;
        }

        // 4. שמירת שדות המשחק
        if (fieldChanged && Object.keys(gameData).length > 0) {
            const [updatedRows] = await db.Games.update(gameData, {
                where: { id },
                transaction,
            });

            if (updatedRows === 0) { createError('GAME NOT FOUND', 404); }
        }

        // 5. שמירת קטגוריות
        if (categoryChanged && Array.isArray(nextCategoryIds)) {
            const updatedGame = await GameService.getGameById(id, transaction);
            await updatedGame.setCategories(nextCategoryIds, transaction);
        }

        // 6. שמירת גלריית התמונות (החלפה מלאה בתוך הטרנזקציה: הוספה / הסרה / שינוי)
        if (imagesChanged && Array.isArray(imagesGallery)) {
            await db.GameImages.destroy({
                where: { gameId: id },
                transaction,
            });

            if (imagesGallery.length > 0) {
                const rowsToInsert = imagesGallery.map((url) => ({
                    gameId: id,
                    url,
                }));

                await db.GameImages.bulkCreate(rowsToInsert, transaction);
            }
        }

        return true;
    },

    // מחיקת משחק לפי ID
    delete: async (id, transaction) => {
        const deletedCount = await db.Games.destroy({
            where: { id },
            transaction,
        });

        // מחזירים true אם נמחק, false אם לא נמצא
        if (deletedCount === 0) { createError('GAME NOT FOUND', 404); }
        return deletedCount > 0;
    },

    // שליפת של משחק לפי ID 
    getGameById: async (id) => {
        const game = await db.Games.findByPk(id);
        return game || null;
    },

    // שליפת  של משחק לפי Slug 
    getGameSlug: async (slug) => {
        const game = await db.Games.findOne({ where: { title: slug } });
        return game || null;
    },

    // שליפת משחק כולל קטגוריות ותמונות לפי ID - שימושי לעמוד פרטי המשחק
    getGameWithRelationsById: async (id) => {
        const game = await db.Games.findByPk(id, {
            include: [
                {
                    model: db.Category,
                    as: 'categories',
                    attributes: ['id', 'name'],
                    through: { attributes: [] }
                },
                {
                    model: db.GameImages,
                    as: 'images',
                    attributes: ['gameId', 'url']
                }
            ],
        });

        return game || null;
    },



    /**************************************************************
העמוד שמציג פרטי המשחק המלאים, תמונות, קטגוריות ומשחקים דומים
    ***********************************************************/
    // שליפת משחק לפי Slug כולל סטטיסטיקות, תמונות וקטגוריות
    getGameBySlug: async (slug) => {
        const game = await db.Games.findOne({
            where: { title: slug },
            attributes: {
                include: [getFavoriteCountLiteral()] // הוספת ספירת לייקים
            },
            include: [
                {
                    model: db.Category,
                    as: 'categories',
                    attributes: ['id', 'name'],
                    through: { attributes: [] }
                },
                {
                    model: db.GamePlayStats,
                    as: 'stats',
                    attributes: ['playCount']
                },
                {
                    model: db.GameImages,
                    as: 'images',
                    attributes: ['url']
                },
            ]
        });

        if (!game) return null;

        const gameData = formatGameCard(game);

        return {
            ...gameData,
            imagesGallery: game.images?.map(i => i.url) || [],
            likeCount: parseInt(game.get('favoriteCount') || 0)
        };
    },

    // שליפת משחקים דומים על בסיס קטגוריות - מחזיר משחקים אקראיים מאותה קטגוריה (לא כולל המשחק הנוכחי)
    getSimilarGames: async (gameId, categoryIds, limit = 4) => {
        if (!categoryIds || categoryIds.length === 0) return [];

        const similarGames = await db.Games.findAll({
            where: {
                id: { [Op.ne]: gameId }
            },
            include: [{
                model: db.Category,
                as: 'categories',
                where: { id: { [Op.in]: categoryIds } },
                attributes: [],
                through: { attributes: [] }
            }],
            limit: limit,
            order: db.sequelize.literal('RANDOM()')
            //order: db.sequelize.literal('RAND()'), משמש ב-MySQL, אבל ב-PostgreSQL צריך להשתמש ב-RANDOM()
        });

        // שימוש בפורמט הקיים שלך לכרטיסי משחק
        return similarGames.map(formatGameCard);
    },



    /***********************************************************
     * אחראי על כל מנועי החיפוש והסינונים המהירים
        ***********************************************************/
    // חיפוש מהיר - מחזיר משחקים שמתחילים באותיות שהוקלדו (לשימוש ב-autocomplete)
    searchGames: async (searchTerm, limit = 4) => {
        const games = await db.Games.findAll({
            attributes: ['id', 'title', 'imageUrl', 'price'],
            order: [['updatedAt', 'DESC']],
            distinct: true,
            where: Sequelize.where(
                Sequelize.fn('LOWER', Sequelize.col('title')),
                { [Op.startsWith]: searchTerm.toLowerCase() }
            ),
            limit: limit
        });
        return games.map(formatGameCard);
    },
    //חיפוש מהיר - חיפוש קטגוריות שמתחילות באותיות שהוקלדו (לשימוש ב-autocomplete)
    searchCategories: async (searchTerm, limit = 3) => {
        //מספק מתודות ופונקציות עזר כדי לבנות שאילתות, פונקציות, והפניות לעמודות בצורה מסודרת
        const { Op, Sequelize } = require('sequelize');

        return await db.Category.findAll({
            where: Sequelize.where(
                Sequelize.fn('LOWER', Sequelize.col('Category.name')),
                { [Op.startsWith]: searchTerm.toLowerCase() }
            ),
            limit: limit,
            include: [{
                model: db.Games,
                as: 'games',
                attributes: [],
                through: { attributes: [] }
            }],
            attributes: [
                'id',
                'name',
                [db.sequelize.fn('COUNT', db.sequelize.col(`games.id`)), "gamesCount"]
            ],
            group: ['Category.id', 'Category.name'],
            subQuery: false,
            raw: true
        });
    },



    /***********************************************************
    העמוד שמציג את החיפוש מתקדם
       ***********************************************************/
    // חיפוש מתקדם - מחזיר משחקים לפי כל הקריטריונים שהמשתמש בחר (שם, קטגוריות, מיון, טווח מחיר)
    getAdvancedSearch: async ({ q, categories, sort, page = 1, limit = 10, minPrice, maxPrice }) => {
        const offset = (page - 1) * limit;
        let whereClause = {};

        if (q && q.trim()) {
            whereClause.title = db.sequelize.where(
                db.sequelize.fn('LOWER', db.sequelize.col('title')),
                { [Op.startsWith]: q.trim().toLowerCase() }
            );
        }

        // לוגיקה של מחיר סופי
        //שאילתא על תנאי WHEN,THEN,ELSE
        const effectivePriceQuery = `
            CASE 
                WHEN "discountPercentage" > 0 AND ("discountUntil" IS NULL OR "discountUntil" > NOW()) 
                THEN "price" * (1.0 - ("discountPercentage" / 100.0)) 
                ELSE "price" 
            END
        `;

        //literal- הכנסת הערך ללא ניקוי
        if (minPrice || maxPrice) {
            const priceConditions = [];
            if (minPrice) {
                priceConditions.push(db.sequelize.where(db.sequelize.literal(effectivePriceQuery), { [Op.gte]: parseFloat(minPrice) }));
            }
            if (maxPrice) {
                priceConditions.push(db.sequelize.where(db.sequelize.literal(effectivePriceQuery), { [Op.lte]: parseFloat(maxPrice) }));
            }
            whereClause[Op.and] = priceConditions;
        }

        let includeArray = getCommonInclude();

        if (categories && categories.length > 0) {
            const catInclude = includeArray.find(i => i.as === 'categories');
            if (catInclude) {
                catInclude.where = { name: { [Op.in]: categories } };
                catInclude.required = true;
            }
        }

        // --- שלב 1: ספירה מדויקת ---
        const totalItems = await db.Games.count({
            where: whereClause,
            include: includeArray,
            distinct: true,
            col: 'id'
        });

        // --- שלב 2: שליפת הנתונים ---
        let order = [['createdAt', 'DESC']];
        if (sort === 'popular') {
            order = [[{ model: db.GamePlayStats, as: 'stats' }, 'playCount', 'DESC']];
        } else if (sort === 'rating') {
            order = [[db.sequelize.literal(`(
                SELECT COALESCE(AVG(rating), 0) 
                FROM user_games AS ug 
                WHERE ug."gameId" = "Games".id
            ) DESC`)]];
        }

        const rows = await db.Games.findAll({
            where: whereClause,
            include: includeArray,
            attributes: { include: [getAvgRatingLiteral()] },
            order: order,
            limit: limit,
            offset: offset,
            subQuery: true// עטיפת תת שאילתא
        });


        return {
            games: rows.map(formatGameCard),
            totalItems: totalItems
        };
    },



    /***********************************************************
 * אחראי על שליפת משחקים לתצוגה הכללית בחנות ( טרנדים, מדורגים)
        ***********************************************************/


    //המשחקים ששיחקו בהם הכי הרבה
    getTrendingGames: async (limit, offset = 0) => {
        const games = await db.Games.findAll({
            ...getHardQuery(),
            limit: limit,
            offset: offset,
            order: [[{ model: db.GamePlayStats, as: 'stats' }, 'playCount', 'DESC']]
        });
        return games.map(formatGameCard);
    },

    // המשחקים עם הציונים הגבוהים ביותר
    getTopRatedGames: async (limit, offset = 0) => {
        const games = await db.Games.findAll({
            ...getHardQuery(),
            limit: limit,
            offset: offset,
            order: [[db.sequelize.literal('avgrating DESC')]]
        });
        return games.map(formatGameCard);
    },

    // המשחקים החדשים ביותר
    getHomeStats: async () => {
        const [gamesCount, usersCount, categoriesCount, upcomingCount] = await Promise.all([
            db.Games.count(),
            db.User.count(),
            db.Category.count(),
            db.Games.count({
                where: {
                    [Op.or]: [
                        { status: 'COMING SOON' },
                        { releaseDate: { [Op.gt]: new Date() } }
                    ]
                }
            })
        ]);

        return {
            gamesCount,
            usersCount,
            categoriesCount,
            upcomingCount
        };
    },

    getCategoryHighlights: async (limit = 5) => {
        return await db.Category.findAll({
            attributes: [
                'id',
                'name',
                [db.sequelize.fn('COUNT', db.sequelize.col('games.id')), "gamescount"]
            ],
            include: [{
                model: db.Games,
                as: 'games',
                attributes: [],
                through: { attributes: [] }
            }],
            group: ['Category.id', 'Category.name'],
            order: [[db.sequelize.literal("gamescount"), 'DESC'], ['name', 'ASC']],
            limit,
            subQuery: false,
            raw: true
        });
    },

    // המשחקים שצפויים לצאת בקרוב (COMING SOON או תאריך עתידי)
    getUpcomingGames: async (limit = 4, offset = 0) => {
        const games = await db.Games.findAll({
            ...getHardQuery(),
            where: {
                [Op.or]: [
                    { status: 'COMING SOON' },
                    { releaseDate: { [Op.gt]: new Date() } }
                ]
            },
            limit,
            offset: offset,

            order: [
                ['releaseDate', 'ASC'],
                ['updatedAt', 'DESC']
            ]
        });

        return games.map(formatGameCard);
    },


};
