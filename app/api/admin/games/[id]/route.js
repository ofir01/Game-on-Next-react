// app/api/games/[id]/route.js
import { NextResponse } from 'next/server';
import { GameService } from '../../../../../services/server/GameService';
import {withTransaction} from '../../../../../utils/runAuditedTransaction'


//עדכון פרטי משחק
export async function PUT(req, { params }) {
    try {
        const { id } = await params;
        const body = await req.json();


        const data = await withTransaction(async (transaction) => {
            return await GameService.update(id, body, transaction);
        },
            (res) => ({
                req,
                action: 'UPDATE',
                targetType: 'Games',
                targetId: id,
            })
        );

        return NextResponse.json({ message: "Updated successfully", data }, { status: 200 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}


// מחיקת משחק וקטגוריות מקושרות
export async function DELETE(req, { params }) {
    try {
        const { id } = await params;
        
        const data = await withTransaction(async (transaction) => {
            return await GameService.delete(id, transaction);
        },
            (res) => ({
                req,
                action: 'DELETE',
                targetType: 'Games',
                targetId: id,
            })
        );

        // 4. תשובה מוצלחת
        return NextResponse.json({ message: "Game and its relations deleted successfully", data }, { status: 200 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}