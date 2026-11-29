"use client";
import { Calendar } from 'lucide-react';

export default function FormatDate({ releaseDate, textColor = "text-cyan-400",icon = true }) {
    if (!releaseDate) {
        return (
            <span className={`inline-flex items-center gap-1 ${textColor}`}>
                <Calendar className="w-3 h-3 shrink-0" />
                <span>Coming Soon</span>
            </span>
        );
    }

    const date = new Date(releaseDate);
    if (isNaN(date.getTime())) {
        return (
            <span className={`inline-flex items-center gap-1 ${textColor}`}>
                <Calendar className="w-3 h-3 shrink-0" />
                <span>Coming Soon</span>
            </span>
        );
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return (
        <span className={`inline-flex items-center gap-1 ${textColor}`}>
            {icon ? <Calendar className="w-3 h-3 shrink-0" /> : null}
            <span  className="font-mono tracking-tight">{`${day}.${month}.${year}`}</span>
        </span>
    );
}





// 1. קבלת התאריך של היום בפורמט טופס (YYYY-MM-DD) לפי זמן מקומי
export function getTodayString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}


// פונקציה שמקבלת תאריך ומחזירה אותו בפורמט קריא
export function formatDateTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';

    return date.toLocaleString('he-IL', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}





// פונקציית עזר בטוחה לאזור הזמן המקומי לשדות קלט
export function formatDateForInput(dateString, includeTime = false){
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';

    if (includeTime) {
        // התאמה לזמן מקומי עבור datetime-local
        const offset = date.getTimezoneOffset();
        const localDate = new Date(date.getTime() - (offset * 60 * 1000));
        return localDate.toISOString().slice(0, 16);
    } else {
        // שליפת שנה, חודש ויום לפי הזמן המקומי נטו (מונע זליגת ימים)
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
};