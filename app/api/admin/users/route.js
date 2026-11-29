import { NextResponse } from 'next/server';
import { UserService } from '../../../../services/server/UserService';
import { logActivity } from '../../../../utils/logActivity';
import { withTransaction } from '../../../../utils/runAuditedTransaction';

// שליפת משתמשים בעלי תפקיד
export async function GET() {
    try {
        const users = await UserService.getStaffUsers();
        return NextResponse.json(users, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

// שליחת הודעות
export async function POST(req) {
    try {
        const { email, customMessage, type, sendToAll } = await req.json();

        if (!sendToAll && !email) {
            return NextResponse.json(
                { message: "Email is required for single user message" },
                { status: 400 }
            );
        }
       
        const data = await withTransaction(async (t) => {
            const res = await UserService.sendMessages({
                email,
                customMessage,
                type,
                sendToAll,
            });

            if (res?.error) {
                const err = new Error(res.error);
                err.status = 404;
                throw err;
            }

            await logActivity({
                req,
                action: 'CREATE',
                targetType: 'message',
                targetId: email || 'ALL_USERS',
                transaction: t,
            });

            return {
                ...res,
            };
        });

        return NextResponse.json({ success: true, data }, { status: 200 });
    } catch (err) {
        const status = err.status || 500;
        const message = status === 500 ? 'שגיאת שרת' : err.message;
        console.error(err);
        return NextResponse.json({ message }, { status });
    }
}
