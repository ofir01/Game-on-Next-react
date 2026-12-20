import { NextResponse } from 'next/server';
import { AuthService } from '../../../../services/server/AuthService.js';


// API Route לטיפול בבקשות איפוס סיסמה
export async function POST(req) {
    try {
        const body = await req.json();
        const { token, newPassword } = body;

        // 1. וולידציה של הנתונים שהתקבלו
        if (!token) {
            return NextResponse.json({ error: 'TOKEN_REQUIRED - Reset identifier (token) missing', }, { status: 400 });
        }

        if (!newPassword || newPassword.length < 6) {
            return NextResponse.json({ error: 'INVALID PASSWORD - The password must contain at least 6 characters.', }, { status: 400 });
        }

        // 2. קריאה לשירות שיצרנו
        const result = await AuthService.resetPassword(token, newPassword);

        // 3. טיפול בשגיאות מהשירות
        if (result.error) {
            return NextResponse.json({ error: result.error, }, { status: 400 });
        }


        // 4. החזרת תשובה חיובית
        return NextResponse.json({
            success: true,
            message: 'The password has been changed successfully! You can now log in with the new password.'
        }, { status: 200 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}