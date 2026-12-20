import { NextResponse } from 'next/server';
import { PurchaseService } from '../../../../../services/server/PurchaseService';
import { withTransaction } from '../../../../../utils/runAuditedTransaction'

// יצירת זיכוי
export async function DELETE(req, { params }) {
    try {
        const { purchaseId } = await params;

        const data = await withTransaction(async (transaction) => {
            return await PurchaseService.refundPurchase(purchaseId, transaction);
        },
            (res) => ({
                req,
                action: 'DELETE',
                targetType: 'refund Purchase',
                targetId: purchaseId,
            })
        );

        return NextResponse.json({ message: "Purchase refunded successfully", data }, { status: 200 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}