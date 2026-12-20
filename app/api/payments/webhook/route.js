import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { GameService } from '../../../../services/server/GameService';
import { UserService } from '../../../../services/server/UserService';
import { PurchaseService } from '../../../../services/server/PurchaseService';
import { getStripe } from '../../../../utils/stripeClient.js';
import { getUserId } from '../../../../utils/verification.js';
import { sendMessage } from '../../../../utils/messages';
import { getResendClient } from '../../../../utils/messages';



// פונקציה זו תטפל בבקשות POST כדי לבצע את תהליך התשלום
export async function POST(req) {
  const resend = getResendClient();
  const stripe = getStripe();
  const rawBody = await req.text();
  const signature = (await headers()).get('stripe-signature');

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );


    //אם התשלום הצליח
    
if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object;

    const userId = intent.metadata?.userId;
    const gameId = intent.metadata?.gameId;
    const purchaseId = intent.metadata?.purchaseId;

    if (!userId || !gameId || !purchaseId) {
        throw new Error('Missing purchase metadata');
    }

    // Find the original pending purchase
    const purchase = await PurchaseService.getById(purchaseId);

    if (!purchase) {
        throw new Error(`Purchase ${purchaseId} not found`);
    }

    // Prevent duplicate processing
    if (purchase.status === 'completed') {
        return NextResponse.json({ received: true });
    }

    // Verify that this payment belongs to the purchase
    if (
        String(purchase.userId) !== String(userId) ||
        String(purchase.gameId) !== String(gameId)
    ) {
        throw new Error('Purchase metadata mismatch');
    }

    // Retrieve user and game
    const [user, game] = await Promise.all([
        UserService.getUserById(userId),
        GameService.getGameById(gameId),
    ]);

    if (!user || !game) {
        throw new Error('User or game not found');
    }

    // Convert Stripe amount from cents to dollars
    const paidAmount = intent.amount / 100;

    // Update the existing pending purchase
    const [updatedRows] = await PurchaseService.completePurchase(
        purchase.id,
        intent.id,
        paidAmount
    );

    // If another webhook already updated the purchase,
    // do not send another receipt
    if (updatedRows === 0) {
        return NextResponse.json({ received: true });
    }

    // Send receipt only after successful database update
    try {
        const receiptMessage = `
            איזה כיף! רכשת בהצלחה את המשחק
            <strong>${game.title}</strong>.<br><br>

            <strong>פרטי הקבלה:</strong><br>
            מספר עסקה: ${intent.id}<br>
            סכום ששולם: $${paidAmount}<br><br>

            המשחק כבר מחכה לך באזור האישי.
        `;

        const emailData = await sendMessage('Purchase_Receipt', {
            user,
            message: receiptMessage,
        });

        await resend.emails.send(emailData);

    } catch (error) {
        console.error('Receipt email error:', error);
    }
}


    return NextResponse.json({ received: true }, { status: 200 });

  } catch (error) {
    console.error('Error processing webhook event:', error);
    return NextResponse.json({ error: error.message }, { status: error.status || 500 });
  }
}









// פונקציה זו תטפל בבקשות GET כדי לבדוק אם המשתמש כבר רכש את המשחק
export async function GET(req) {
  try {
    // 1. שליפת ה-gameId משורת הכתובת (Query Parameters)
    // לדוגמה: /api/payments/process?gameId=5
    const gameId = req.nextUrl.searchParams.get('gameId');
    if (!gameId) {
      return NextResponse.json({ error: 'GAME_ID_REQUIRED' }, { status: 400 });
    }

    // 2. אימות משתמש מתוך ההדרים (Headers)
    const userId = await getUserId(req);
    if (!userId) {
      return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const user = await UserService.getUserById(userId);
    if (!user) {
      return NextResponse.json({ error: 'USER NOT FOUND' }, { status: 404 });
    }

    // 3. שליפת נתוני המשחק מה-DB
    const game = await GameService.getGameById(gameId);
    if (!game) {
      return NextResponse.json({ error: 'GAME NOT FOUND' }, { status: 404 });
    }
    // 4. בדיקה האם המשתמש כבר רכש את המשחק בעבר
    const existingPurchase = await PurchaseService.getCompleted(user.id, game.id);

    // 5. החזרת התשובה ללקוח עם פרטי המשחק וסטטוס הרכישה
    return NextResponse.json({
      success: true,
      game: {
        id: game.id,
        title: game.title,
        price: game.price,
      },
      isPurchased: !!existingPurchase, // מחזיר true אם הרכישה קיימת, false אם לא
      purchaseDetails: existingPurchase ? {
        transactionId: existingPurchase.transaction_id,
        purchasedAt: existingPurchase.createdAt
      } : null
    }, { status: 200 });

  } catch (error) {
    console.log("error: ", error.message);
    return NextResponse.json({ error: error.message }, { status: error.status || 500 });
  }
}