'use client';

import { useState, useEffect } from 'react';

export function useNetworkStatus() {
  const [status, setStatus] = useState({
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    downlink: 0,   // מהירות הורדה משוערת (Mb/s)
    rtt: 0,        // פינג (Ping) במילי-שניות
    saveData: false,
    type: 'unknown' // עדיף להתחיל ב-unknown כדי למנוע הצגת מידע שגוי בטעינה הראשונית
  });

  useEffect(() => {
    // הגנה נוספת לוודא שאנחנו בצד הלקוח
    if (typeof window === 'undefined') return;

    const handleStatusChange = () => {
      // ב-JS רגיל אין צורך ב-as any, פשוט ניגשים למאפיינים
      const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      
      if (connection) {
        setStatus({
          online: navigator.onLine,
          downlink: connection.downlink || 0,
          rtt: connection.rtt || 0,
          saveData: !!connection.saveData,
          type: connection.effectiveType || connection.type || 'unknown'
        });
      } else {
        // דפדפנים ישנים (פיירפוקס/ספארי) - תמיכה בסיסית
        setStatus(prev => ({
          ...prev,
          online: navigator.onLine,
          type: 'unknown'
        }));
      }
    };

    // בדיקה ראשונית
    handleStatusChange();

    // מאזינים לסטטוס חיבור רגיל
    window.addEventListener('online', handleStatusChange);
    window.addEventListener('offline', handleStatusChange);
    
    // האזנה לשינויים בתוך אובייקט החיבור (אם קיים)
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    
    if (connection && typeof connection.addEventListener === 'function') {
      connection.addEventListener('change', handleStatusChange);
    }

    return () => {
      window.removeEventListener('online', handleStatusChange);
      window.removeEventListener('offline', handleStatusChange);
      
      if (connection && typeof connection.removeEventListener === 'function') {
        connection.removeEventListener('change', handleStatusChange);
      }
    };
  }, []);

  return status;
}