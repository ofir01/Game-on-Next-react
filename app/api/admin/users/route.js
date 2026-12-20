import { NextResponse } from 'next/server';
import { UserService } from '../../../../services/server/UserService';
import { logActivity } from '../../../../utils/logActivity';

// שליפת משתמשים בעלי תפקיד
export async function GET() {
    try {
        const users = await UserService.getStaffUsers();
        return NextResponse.json(users, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}

// שליחת הודעות
export async function POST(req) {
    try {
        const { email, customMessage, type, sendToAll } = await req.json();

        if (!sendToAll && !email) {
            return NextResponse.json({ error: "Email is required for single user message" }, { status: 400 });
        }

        //תיעוד, ואם לא יצליח תיזרק שגיאה
        await logActivity({
            req,
            action: 'CREATE',
            targetType: 'message',
            targetId: email || 'ALL_USERS',
        });

        //שליחת ההודעות רק לאחר שהכל תקין
        const res = await UserService.sendMessages({
            email,
            customMessage,
            type,
            sendToAll,
        });
        if (res?.error) {
            const error = new Error(res.error);
            error.status = 404;
            throw error;
        }
        return NextResponse.json({ message: 'Message sent successfully', res }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}
