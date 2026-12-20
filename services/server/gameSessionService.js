

const { QueryTypes } = require('sequelize');


const db = require('../../db/models');
const SESSION_RESULTS = ['won', 'lost'];
const GAME_EVENTS = ['STARTED', 'FINISHED', 'ABORTED'];

const USER_GAME_STATUS_BY_SESSION_STATUS = {
    started: 'Playing',
    finished: 'Completed',
    abandoned: 'Dropped',
};



// פונקציה שמוודאת שהמשחק קיים במסד הנתונים ומחזירה את האובייקט שלו
const assertEventData = (data) => {
    if (data === undefined || data === null) return null;

    if (Array.isArray(data) || typeof data !== 'object') {
        const error = new Error('data must be an object');
        error.status = 400;
        throw error;
    }

    return data;
};

// פונקציה שמוודאת שהאירוע הוא אחד מהאירועים המוכרים (STARTED, FINISHED, ABORTED)
const assertGameEvent = (event) => {
    const safeEvent = String(event || '').toUpperCase();

    if (!GAME_EVENTS.includes(safeEvent)) {
        const error = new Error(`event must be one of: ${GAME_EVENTS.join(', ')}`);
        error.status = 400;
        throw error;
    }

    return safeEvent;
};

// פונקציה שמוודאת שהמשחק קיים במסד הנתונים ומחזירה את האובייקט שלו
const assertSessionResult = (result) => {
    if (result === undefined || result === null) return null;

    const safeResult = String(result).toLowerCase();

    if (!safeResult || !SESSION_RESULTS.includes(safeResult)) {
        const error = new Error(`result must be one of: ${SESSION_RESULTS.join(', ')}`);
        error.status = 400;
        throw error;
    }

    return safeResult;
};

// פונקציה שמוודאת שהמשחק קיים במסד הנתונים ומחזירה את האובייקט שלו
const resolveGame = async (gameId, transaction) => {
    const game = await db.Games.findByPk(gameId, { transaction });

    if (!game) {
        const error = new Error('Game not found');
        error.status = 404;
        throw error;
    }

    return game;
};

// פונקציה שממירה את הסשן למבנה שטוח להחזיר ללקוח
/*
const serializeSession = (session) => {
    const plain = session?.get ? session.get({ plain: true }) : session;
    if (!plain) return null;

    return {
        id: plain.id,
        gameId: plain.gameId,
        status: plain.status,
        result: plain.result,
        score: plain.score,
        durationSeconds: plain.durationSeconds,
        data: plain.data,
        createdAt: plain.createdAt,
        updatedAt: plain.updatedAt,
    };
};
*/


// פונקציה שממירה את הסשן למבנה שטוח ונוח להצגה בטבלת תוצאות (Leaderboard)
const touchUserGame = async (userId, gameId, sessionStatus, transaction) => {
    const userGameStatus = USER_GAME_STATUS_BY_SESSION_STATUS[sessionStatus];
    if (!userGameStatus) return;

    const [userGame, created] = await db.UserGame.findOrCreate({
        where: { userId, gameId },
        defaults: {
            status: userGameStatus,
            isFavorite: false,
            rating: null,
        },
        transaction,
    });

    if (sessionStatus === 'abandoned' && userGame.status === 'Completed') return;

    if (!created && userGame.status !== userGameStatus) {
        userGame.status = userGameStatus;
        await userGame.save({ transaction });
        //console.log('touchUserGame:', { userId, gameId, sessionStatus, userGameStatus, created });
    }
};

// פונקציה שמעדכנת את סטטיסטיקות המשחק (מספר הפעמים שהמשחק שוחק והזמן האחרון ששוחק)
const incrementPlayStats = async (gameId, transaction) => {
    const [stats] = await db.GamePlayStats.findOrCreate({
        where: { gameId },
        defaults: {
            playCount: 0,
            lastPlay: new Date(),
        },
        transaction,
    });

    await stats.increment('playCount', { by: 1, transaction });
    stats.lastPlay = new Date();
    await stats.save({ transaction });
};











const normalizeDifficulty = (difficulty) => {
    if (difficulty === undefined || difficulty === null || difficulty === '') {
        return null;
    }

    if (typeof difficulty !== 'string') {
        const error = new Error('difficulty must be a string');
        error.status = 400;
        throw error;
    }

    const normalized = difficulty.trim().toLowerCase();
    return normalized || null;
};

const normalizeAttempts = (attempts, fallback = 1) => {
    if (attempts === undefined || attempts === null || attempts === '') {
        return fallback;
    }

    const parsed = Number(attempts);
    if (!Number.isInteger(parsed) || parsed < 1) {
        const error = new Error('attempts must be a positive integer');
        error.status = 400;
        throw error;
    }

    return parsed;
};


// פונקציה שממירה את הסשן למבנה שטוח להחזיר ללקוח
const serializeSession = (session) => {
    const plain = session?.get ? session.get({ plain: true }) : session;
    if (!plain) return null;

    return {
        id: plain.id,
        gameId: plain.gameId,
        status: plain.status,
        result: plain.result,
        score: plain.score,
        durationSeconds: plain.durationSeconds,
        difficulty: plain.difficulty,
        attempts: plain.attempts,
        createdAt: plain.createdAt,
        updatedAt: plain.updatedAt,
    }
}






export const gameSessionService = {
    // פונקציה שמחזירה את רשימת המנצחים המובילים במשחק מסוים בעדיפות לדרגת קושי גבוהה
    getTopWinners: async ({ gameId, limit = 3 } = {}) => {
        await resolveGame(gameId);

        //שולף את כל התוצאות שהסתיימו בניצחון, מתוכם שולף לכל משתמש לפי קושי, ולבסוף שולף כמה תוצאות הכי גבוהות
        const rows = await db.sequelize.query(
            `
        WITH SessionWithDifficulty AS (
            SELECT
                gs."id",
                gs."userId",
                gs."score",
                gs."durationSeconds",
                gs."difficulty",
                gs."attempts",
                u."email",
                CASE LOWER(COALESCE(gs."difficulty", ''))
                    WHEN 'hard' THEN 3
                    WHEN 'medium' THEN 2
                    WHEN 'easy' THEN 1
                    ELSE 0
                END AS difficulty_rank
            FROM "game_sessions" AS gs
            LEFT JOIN "users" AS u
                ON u."id" = gs."userId"
            WHERE gs."gameId" = :gameId
              AND gs."result" = 'won'
        ),
        RankedSessions AS (
            SELECT
                *,
                ROW_NUMBER() OVER (
                    PARTITION BY "userId"
                    ORDER BY difficulty_rank DESC, "score" DESC, "durationSeconds" ASC, "id" ASC
                ) AS rn
            FROM SessionWithDifficulty
        ),
        TopPerUser AS (
            SELECT
                "id",
                "userId",
                "score",
                "durationSeconds",
                "difficulty",
                "attempts",
                "email",
                difficulty_rank
            FROM RankedSessions
            WHERE rn = 1
            ORDER BY difficulty_rank DESC, "score" DESC, "durationSeconds" ASC, "id" ASC
            LIMIT :limit
        )
        SELECT *
        FROM TopPerUser
        ORDER BY difficulty_rank DESC, "score" DESC, "durationSeconds" ASC, "id" ASC;
        `,
            {
                replacements: { gameId, limit },
                type: QueryTypes.SELECT,
            }
        );

        // המרה של התוצאות למבנה שטוח ונוח להצגה בטבלת תוצאות (Leaderboard)
        return rows.map((row) => ({
            email: row.email,
            score: row.score,
            durationSeconds: row.durationSeconds || "-",
            difficulty: row.difficulty || "-",
            attempts: row.attempts || "-",
        }));
    },

    // פונקציה שמטפלת ביצירת סשן חדש ומחזירה את המידע שלו
    start: async (userId, { gameId, difficulty, attempts } = {}) => {
        const safeDifficulty = normalizeDifficulty(difficulty);
        const safeAttempts = normalizeAttempts(attempts, 1);

        return db.sequelize.transaction(async (transaction) => {
            const game = await resolveGame(gameId, transaction);

            const session = await db.GameSession.create({
                userId,
                gameId: game.id,
                status: 'started',
                score: 0,
                durationSeconds: 0,
                difficulty: safeDifficulty,
                attempts: safeAttempts,
                result: null,
            }, { transaction });

            await touchUserGame(userId, game.id, 'started', transaction);
            await incrementPlayStats(game.id, transaction);

            return serializeSession(session);
        });
    },

    // פונקציה שמטפלת בסיום המשחק ומעדכנת את הסשן עם התוצאה והנתונים הנלווים
    finish: async (userId, { sessionId, gameId, data, result, score, durationSeconds: clientDuration, difficulty, attempts } = {}) => {
        const safeData = assertEventData(data) || {};
        const safeResult = assertSessionResult(result) || 'lost';

        // תמיכה גם בשליחה ישירה ב-payload וגם בתוך data (לתאימות לאחור)
        const rawScore = score ?? safeData.score ?? 0;
        const finalScore = Number(rawScore) || 0;

        const rawDifficulty = difficulty ?? safeData.difficulty ?? null;
        const rawAttempts = attempts ?? safeData.attempts;

        return db.sequelize.transaction(async (transaction) => {
            const game = await resolveGame(gameId, transaction);
            let session = null;

            if (sessionId) {
                session = await db.GameSession.findOne({
                    where: {
                        id: sessionId,
                        userId,
                        gameId: game.id,
                    },
                    transaction,
                    lock: true,
                });
            }

            const safeDifficulty = normalizeDifficulty(rawDifficulty) ?? session?.difficulty ?? null;
            const safeAttempts = normalizeAttempts(rawAttempts, session?.attempts ?? 1);

            if (!session) {
                session = await db.GameSession.create({
                    userId,
                    gameId: game.id,
                    status: 'started',
                    score: 0,
                    durationSeconds: 0,
                    difficulty: safeDifficulty,
                    attempts: safeAttempts,
                    result: null,
                }, { transaction });
            }

            // חישוב משך הזמן בשניות מהיצירה ועד עכשיו (או שימוש בערך שנשלח אם תקין)
            const now = new Date();
            const elapsedSeconds = Math.max(
                0,
                Math.floor((now.getTime() - new Date(session.createdAt).getTime()) / 1000)
            );
            const durationSeconds =
                Number.isFinite(Number(clientDuration)) && Number(clientDuration) >= 0
                    ? Number(clientDuration)
                    : elapsedSeconds;

            session.status = 'finished';
            session.result = safeResult;
            session.score = finalScore;
            session.durationSeconds = durationSeconds;
            session.difficulty = safeDifficulty;
            session.attempts = safeAttempts;
            await session.save({ transaction });

            await touchUserGame(userId, game.id, 'finished', transaction);

            return serializeSession(session);
        });
    },

    // פונקציה שמטפלת בסשן שננטש (abandoned) על ידי המשתמש או על ידי סגירת הדף
    abandon: async (userId, { sessionId, gameId } = {}) => {
        return db.sequelize.transaction(async (transaction) => {
            const game = await resolveGame(gameId, transaction);
            const session = await db.GameSession.findOne({
                where: {
                    id: sessionId,
                    userId,
                    gameId: game.id,
                },
                transaction,
                lock: true,
            });

            if (!session) {
                const error = new Error('Game session not found');
                error.status = 404;
                throw error;
            }

            const now = new Date();
            const durationSeconds = Math.max(
                0,
                Math.floor((now.getTime() - new Date(session.createdAt).getTime()) / 1000)
            );

            session.status = 'abandoned';
            session.result = null;
            session.durationSeconds = durationSeconds;
            await session.save({ transaction });

            await touchUserGame(userId, game.id, 'abandoned', transaction);

            return serializeSession(session);
        });
    },

    // פונקציה שמטפלת באירועי המשחק השונים ומפנה אותם לפונקציות המתאימות
    handleEvent: async (userId, payload = {}) => {
        const safeEvent = assertGameEvent(payload.event);

        if (safeEvent === 'STARTED') {
            return gameSessionService.start(userId, payload);
        }

        if (safeEvent === 'FINISHED') {
            return gameSessionService.finish(userId, payload);
        }

        return gameSessionService.abandon(userId, payload);


    },

};
