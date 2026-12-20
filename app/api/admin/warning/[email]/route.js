import { NextResponse } from 'next/server';
import { withTransaction } from '../../../../../utils/runAuditedTransaction'
import { WarningService } from '../../../../../services/server/WarningService';



//עדכון תפקיד חדש
export async function PUT(req, { params }) {
    try {
        // שליפת האימייל מהפרמטרים של הכתובת
        const { email } = await params;
        console.log('email: ',email)
        if (!email) {
            return NextResponse.json({ error: "Email is required" }, { status: 400 });
        }

        const data = await withTransaction(async (transaction) => {
            return await WarningService.removeWarning(email, transaction);
        },
            (res) => ({
                req,
                action: 'UPDATE',
                targetType: 'Warning',
                targetId: email,
            })
        );

        return NextResponse.json({
            message: 'Warning updated successfully',
            user: data
        }, { status: 200 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}