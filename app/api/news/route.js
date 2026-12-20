import { NextResponse } from 'next/server';
import { NewsService } from '../../../services/server/NewsService';

// קבלת כל הידיעות עם אפשרות לפג'ינציה
export async function POST(req) {
    try {
        const body = await req.json();

        const page = parseInt(body.page) || 1;
        const limit = parseInt(body.limit) || 5;

        // קריאה לשירות
        const data = await NewsService.get({ page, limit });

        // החזרת הנתונים בפורמט עשיר יותר שכולל מידע על העמודים
        return NextResponse.json(data, { status: 200 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}