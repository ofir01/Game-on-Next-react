import { NextResponse } from 'next/server';
import { CategoryService } from '../../../../../services/server/CategoryService';
import { withTransaction } from '../../../../../utils/runAuditedTransaction';





// PUT - עדכון
export async function PUT(req, { params }) {
    try {
        const body = await req.json();
        const { id } = await params;

        const data = await withTransaction(async (transaction) => {
            return await CategoryService.update(id, body.name, transaction);
        },
            (res) => ({
                req,
                action: 'UPDATE',
                targetType: 'category',
                targetId: id,
            })
        );

        return NextResponse.json({ message: "Updated successfully", data }, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}

// DELETE - מחיקה
export async function DELETE(req, { params }) {
    try {
        const { id } = await params;

        const data = await withTransaction(async (transaction) => {
            return  await CategoryService.delete(id,transaction);
        },
            (res) => ({
                req,
                action: 'DELETE',
                targetType: 'category',
                targetId: id,
            })
        );
   
        return NextResponse.json({ message: "Category and its relations deleted successfully" }, { status: 201 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}