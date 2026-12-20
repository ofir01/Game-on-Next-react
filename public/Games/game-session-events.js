//כדי לא לדרוס משתנים של המשחקים עצמם
(function () {
    if (typeof window === 'undefined') return;
    const ENDPOINT = '/api/game-session';
    const IDENTITY_STORAGE_KEY = 'game-session:identity';

    // פונקציית עזר לוודא שמה שמקבלים הוא מספר שלם וחיובי אמיתי
    const toPositiveInt = (value) => {
        const number = Number(value);
        return Number.isInteger(number) && number > 0 ? number : null;
    };

    // שולפים את ה-gameId מהסשן-סטורג' אם הוא כבר שמור שם מראש
    const readStoredGameId = () => {
        try {
            const identity = JSON.parse(window.sessionStorage.getItem(IDENTITY_STORAGE_KEY) || '{}');
            return toPositiveInt(identity.gameId);
        } catch {
            return null;
        }
    };

    // מנסים להבין מה ה-gameId מכל מקור אפשרי: פרמטר ישיר, URL, או מהסטורג'
    const getGameId = (explicitGameId) => {
        const safeExplicitGameId = toPositiveInt(explicitGameId);
        if (safeExplicitGameId) return safeExplicitGameId;

        const params = new URLSearchParams(window.location.search);
        return toPositiveInt(params.get('gameId')) || readStoredGameId();
    };

    const getSessionStorageKey = (gameId) => `game-session:${gameId}:session-id`;

    // מעטפת נוחה ל-fetch שמדברת עם השרת ומטפלת בשגיאות בצורה מסודרת
    const request = async (method, payload) => {
        const response = await fetch(ENDPOINT, {
            method,
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(payload),
        });

        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(body.message || 'Game session request failed');
        }

        return body.data;
    };

    // ממירים כל מיני וריאציות של תוצאות למשהו אחיד שהשרת מצפה לקבל (won / lost)
    const normalizeResult = (result) => {
        if (!result) return undefined;
        const value = String(result).toLowerCase();

        if (['win', 'won', 'success'].includes(value)) return 'won';
        if (['loss', 'lose', 'lost', 'fail', 'failed'].includes(value)) return 'lost';

        return value;
    };

    // המוח המרכזי: יוצר את האובייקט שמנהל את כל מחזור החיים של המשחק
    const createActions = ({ gameId, getData, autoStart = true } = {}) => {
        const safeGameId = getGameId(gameId);
        let sessionId = safeGameId
            ? toPositiveInt(window.sessionStorage.getItem(getSessionStorageKey(safeGameId)))
            : null;
        let closing = false; // דגל שמונע קריאות כפולות בזמן סגירה

        // אוספים את הנתונים מהפונקציה של המשחק ומצרפים אליהם נתונים נוספים אם הועברו
        const readData = (extraData) => ({
            ...(typeof getData === 'function' ? getData() || {} : {}),
            ...(extraData || {}),
        });

        // מתחיל את הסשן מול השרת ושומר את ה-ID בסשן-סטורג'
        const start = async () => {
            if (!safeGameId) return null;
            if (sessionId) return { id: sessionId, gameId: safeGameId };
            closing = false;

            try {
                const session = await request('POST', {
                    gameId: safeGameId,
                    event: 'STARTED',
                });

                sessionId = session?.id || null;
                if (sessionId) {
                    window.sessionStorage.setItem(getSessionStorageKey(safeGameId), String(sessionId));
                }

                return session;
            } catch (err) {
                console.error('Failed to start game session:', err);
                return null;
            }
        };

        // מדווח שהמשחק נגמר (נצחון/הפסד), שולח את התוצאות ומנקה את הסטורג'
        const finish = async (result, data) => {
            if (!safeGameId || !sessionId || closing) return null;
            closing = true;

            try {
                const payload = {
                    gameId: safeGameId,
                    sessionId,
                    event: 'FINISHED',
                    result: normalizeResult(result),
                    data: readData(data),
                };

                const session = await request('POST', payload);

                window.sessionStorage.removeItem(getSessionStorageKey(safeGameId));
                sessionId = null;
                return session;
            } catch (err) {
                console.error('Failed to finish game session:', err);
                closing = false; // משחררים את הדגל אם נכשל כדי לאפשר ניסיון חוזר
                return null;
            }
        };

        // במקרה שהשחקן סוגר את הטאב או בורח באמצע - שולחים דיווח נטישה בטוח ברקע
        const abandon = () => {

            if (!safeGameId || !sessionId || closing) return;
            closing = true;

            const payload = JSON.stringify({
                gameId: safeGameId,
                sessionId,
                event: 'ABORTED',
            });

            // משתמשים ב-sendBeacon כי fetch רגיל נכשל כשהדפדפן סוגר את העמוד
            if (navigator.sendBeacon) {
                const blob = new Blob([payload], { type: 'application/json' });
                navigator.sendBeacon(ENDPOINT, blob);
            }

            window.sessionStorage.removeItem(getSessionStorageKey(safeGameId));
            sessionId = null;
        };

        // תופס כשהמשתמש עובר לטאב אחר או סוגר את הדפדפן ומפעיל נטישה אוטומטית
        /* const handleVisibilityChange = () => {
             if (document.visibilityState === 'hidden' && sessionId && !closing) {
                 abandon();
             }
         };
 
         window.addEventListener('visibilitychange', handleVisibilityChange);*/

        //תופס רק כאשר משתמש משנה דף באותו התאב
        const handlePageHide = (event) => {
            // נשלח רק כשהעמוד באמת עוזב/נסגר, ולא סתם בהחלפת לשונית ברקע
            if (sessionId && !closing) {
                abandon();
            }
        };

        window.addEventListener('pagehide', handlePageHide);

        // לסגירת תאב
        //offline - להתנתקות מהרשת
        //Timeout - יש להוסיף בשרת לסשן פתוח

        const tracker = {
            start,
            finish,
            abandon,
            isClosing: () => closing,
            getSessionId: () => sessionId,
            __isGameSessionTracker: true,
        };

        window.gameSessionActions = tracker;
        if (autoStart) {
            setTimeout(() => tracker.start(), 0);
        }

        return tracker;
    };

    window.GameSessionEvents = { createActions };
})();

// פונקציית עזר גלובלית ונוחה מבחוץ כדי לסיים משחק בקלות יחד עם הנתונים שלו
async function finishGameSession(result, data) {
    if (window.gameSessionActions?.isClosing()) return null;

    return window.gameSessionActions
        ? window.gameSessionActions.finish(result, data)
        : null;
}