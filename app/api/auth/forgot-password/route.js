import { NextResponse } from 'next/server';
import { AuthService } from '../../../../services/server/AuthService.js';



// API Route לטיפול בבקשות איפוס סיסמה
export async function POST(req) {
    try {
        const body = await req.json();
        const { email } = body;

        // 1. וולידציה בסיסית
        if (!email) {
            return NextResponse.json({
                error: 'EMAIL REQUIRED',
            }, { status: 400 });
        }

        // 2. קריאה לשירות שיצרנו
        const result = await AuthService.forgotPassword(email);

        // 3. טיפול בשגיאות
        if (result.error) {
            return NextResponse.json({
                error: result.error,
            }, { status: 400 });
        }

        // 4. החזרת תשובה חיובית
        return NextResponse.json({
            success: true,
            message: 'Password reset email sent successfully',
        }, { status: 200 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });

    }
}