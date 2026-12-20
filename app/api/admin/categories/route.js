import { NextResponse } from 'next/server';
import { CategoryService } from '../../../../services/server/CategoryService';
import { withTransaction } from '../../../../utils/runAuditedTransaction';



// POST - הוספה
export async function POST(req) {
    try {
        const body = await req.json();
        const data = await withTransaction(async (transaction) => {
            return await CategoryService.create(body.name, transaction);
        },
            (res) => ({
                req,
                action: 'UPDATE',
                targetType: 'category',
                targetId: res.id,
            })
        );
        return NextResponse.json({ message: "Category added successfully", data }, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}

