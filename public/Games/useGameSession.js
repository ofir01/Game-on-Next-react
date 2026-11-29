"use client";

import { useEffect, useRef, useCallback } from 'react';
import '../Games/game-session-events.js'; 

export function useGameSession({ getData, resetKey } = {}) {
  const trackerRef = useRef(null);
  const currentSessionIdRef = useRef(null);
  const isStartedRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const initSession = async () => {
      if (typeof window === 'undefined' || !window.GameSessionEvents) return;

      // מאפסים טרקר חדש לסיבוב הנוכחי
      const tracker = window.GameSessionEvents.createActions({
        getData,
        autoStart: false // חשוב! מונע מהקובץ לפתוח סשן אוטומטי מאחורי הקלעים
      });

      trackerRef.current = tracker;
      isStartedRef.current = false;

      // פותחים סשן חדש ונקי מול השרת
      try {
        const session = await tracker.start();
        if (isMounted && session?.id) {
          currentSessionIdRef.current = session.id;
          isStartedRef.current = true;
        }
      } catch (err) {
        console.error("Failed to start session:", err);
      }
    };

    initSession();

    // ניקוי ביציאה מהסיבוב או מהדף
    return () => {
      isMounted = false;
      if (trackerRef.current && !trackerRef.current.isClosing()) {
        trackerRef.current.abandon();
      }
      currentSessionIdRef.current = null;
      trackerRef.current = null;
    };
  }, [resetKey]);

  // פונקציית סיום המשחק שמעבירה את הנתונים המעודכנים בדיוק לסשן הפעיל
  const finishGame = useCallback(async (result, extraData) => {
    const tracker = trackerRef.current;
    if (!tracker || tracker.isClosing()) return null;

    try {
      const res = await tracker.finish(result, extraData);
      return res;
    } catch (err) {
      console.error("Failed to finish session:", err);
      return null;
    }
  }, []);

  return { finishGame };
}