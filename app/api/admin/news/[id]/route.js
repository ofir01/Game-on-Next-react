import { NextResponse } from 'next/server';
import { NewsService } from '../../../../../services/server/NewsService';
import { withTransaction } from '../../../../../utils/runAuditedTransaction';


// עדכון ידיעה קיימת
export async function PUT(req, { params }) {
    try {
        // 1. חילוץ נתונים
        const { id } = await params;
        const body = await req.json();

        // 2. ולידציות 
        if (!id || !body) {
            return NextResponse.json({ error: "Missing update data OR No ID provided" }, { status: 400 });
        }

        const data = await withTransaction(async (transaction) => {
            return await NewsService.update(id, body, transaction);
        },
            (res) => ({
                req,
                action: 'UPDATE',
                targetType: 'News',
                targetId: id,
            })
        );

        return NextResponse.json({ message: "News updated successfully", data });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}

// מחיקת ידיעה קיימת
export async function DELETE(req, { params }) {
    try {
        const { id } = await params;

        // בדיקת קיום מזהה לפני ביצוע פעולה
        if (!id) {
            return NextResponse.json({ error: "No ID provided for deletion" }, { status: 400 });
        }

        const data = await withTransaction(async (transaction) => {
            return await NewsService.delete(id,transaction);
        },
            (res) => ({
                req,
                action: 'DELETE',
                targetType: 'News',
                targetId: id,
            })
        );
     
        return NextResponse.json({ message: "Deleted successfully" });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}

