import { NextResponse } from 'next/server';
import { NewsService } from '../../../../services/server/NewsService';
import { withTransaction } from '../../../../utils/runAuditedTransaction';

// יצירת חדשות
export async function POST(req) {
    try {
        const body = await req.json();

        if (!body.title) {
            return NextResponse.json({ error: "Missing title" }, { status: 400 });
        }

        const data = await withTransaction(async (transaction) => {
            return await NewsService.create(body, transaction);
        },
            (res) => ({
                req,
                action: 'CREATE',
                targetType: 'News',
                targetId: res?.id,
            })
        );

        return NextResponse.json(
            { message: "News created successfully", news: data },
            { status: 201 }
        );

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}