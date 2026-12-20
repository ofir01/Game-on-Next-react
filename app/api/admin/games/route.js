
import { NextResponse } from 'next/server';
import { GameService } from '../../../../services/server/GameService.js';
import { withTransaction } from '../../../../utils/runAuditedTransaction';

// יצירת משחק חדש עם קטגוריות
export async function POST(req) {
    try {
        const body = await req.json();
        const { categoryIds, imagesGallery, ...gameFields } = body;

        // 1. בדיקת תקינות בסיסית (Validation)
        if (!gameFields.title || !categoryIds || categoryIds.length === 0) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const data = await withTransaction(async (transaction) => {
            return await GameService.create(gameFields, categoryIds, imagesGallery, transaction);
        },
            (res) => ({
                req,
                action: 'CREATE',
                targetType: 'Games',
                targetId: res?.id,
            })
        );
        
        return NextResponse.json({ message: 'Game created successfully', data }, { status: 201 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}









