import { NextResponse } from 'next/server';
import { getStripe } from '../../../../utils/stripeClient.js';
import { GameService } from '../../../../services/server/GameService';
import { PurchaseService } from '../../../../services/server/PurchaseService';
import { getUserId } from '../../../../utils/verification.js';

//אובייקט התשלום
/* 
paymentIntent:  {
   id: 'pi_3Un44TE4heZj6rdq0MmVp8AU',
   object: 'payment_intent',
   allowed_payment_method_types: null,
   amount: 2999,
   amount_capturable: 0,
   amount_details: { tip: {} },
   amount_received: 0,
   application: null,
   application_fee_amount: null,
   automatic_payment_methods: { allow_redirects: 'always', enabled: true },
   canceled_at: null,
   cancellation_reason: null,
   capture_method: 'automatic_async',
   client_secret: 'pi_3Un44TE4heZj6rdq0MmVp8AU_secret_zkdPZWiJQkzeHVkmr6vwPPAvD',
   confirmation_method: 'automatic',
   created: 1797373185,
   currency: 'usd',
   customer: null,
   customer_account: null,
   description: null,
   excluded_payment_method_types: null,
   last_payment_error: null,
   latest_charge: null,
   livemode: false,
   managed_payments: { enabled: false },
   metadata: { gameId: '17', purchaseId: '21', userId: '21' },
   next_action: null,
   on_behalf_of: null,
   payment_method: null,
   payment_method_configuration_details: { id: 'pmc_1U17P4E4heZj6rdqQ2dQgkx3', parent: null },
   payment_method_options: {
     amazon_pay: { express_checkout_element_session_id: null },
     card: {
       installments: null,
       mandate_options: null,
       network: null,
       request_three_d_secure: 'automatic'
     },
     cashapp: {},
     klarna: { preferred_locale: null },
     link: { persistent_token: null }
   },
   payment_method_types: [ 'card', 'klarna', 'link', 'cashapp', 'amazon_pay' ],
   payment_record: null,
   processing: null,
   receipt_email: null,
   review: null,
   setup_future_usage: null,
   shared_payment_granted_token: null,
   shipping: null,
   source: null,
   statement_descriptor: null,
   statement_descriptor_suffix: null,
   status: 'requires_payment_method',
   transfer_data: null,
   transfer_group: null
 }

*/

export async function POST(req) {
    let pendingRecord = null;
    try {
        const stripe = getStripe();
        const { gameId } = await req.json();

        //בודק שהמשתמש מחובר
        const userId = await getUserId(req);
        if (!userId) {
            return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
        }

        //שליפהת המשחק כדי לא להסתמך על הנתונים שנשלחו מה-UI (כדי למנוע זיופים)
        const game = await GameService.getGameById(gameId);
        if (!game) {
            return NextResponse.json({ error: 'GAME NOT FOUND' }, { status: 404 });
        }
        //בודק שהמשחק זמין
        if (game.status === 'OUT OF STOCK' || game.status === 'COMING SOON') {
            return NextResponse.json({ error: 'GAME NOT AVAILABLE' }, { status: 400 });
        }

        // בדיקה אם המשתמש כבר רכש את המשחק
        // בדיקה אם המשתמש כבר רכש
        const existingPurchase = await PurchaseService.getCompleted(userId, game.id);
        if (existingPurchase) {
            return NextResponse.json({ alreadyOwned: true });
        }

        // חישוב מחיר
        const amount = Math.round(Number(game.finalPrice) * 100);

        // בדיקה אם קיימת רכישה בהמתנה
        let record = await PurchaseService.getPending(userId, game.id);

        // אם לא קיימת, יוצרים חדשה
        if (!record) {

            const result = await PurchaseService.create({
                userId,
                gameId: game.id,
                pricePaid: amount,
                transactionId: null,
                status: 'pending'
            });

            record = result.record;

            if (!record) {
                return NextResponse.json(
                    { error: 'Unable to create purchase' },
                    { status: 500 }
                );
            }

            // ייתכן שבקשה מקבילה כבר יצרה רשומה
            if (!result.created && record.status === 'completed') {
                return NextResponse.json({ alreadyOwned: true });
            }
        }

        // המשך תשלום קיים או יצירת חדש
        const payment = await createOrResumePayment(
            stripe,
            record,
            amount,
            game.id,
            userId
        );

        return NextResponse.json(payment, { status: 200 });
    } catch (err) {
        // אם נוצרה רשומת pending אבל התהליך נכשל לפני שנוצר חיוב — מוחקים אותה
        if (pendingRecord?.id) {
            await PurchaseService.deletePending(pendingRecord.id);
        }
        return NextResponse.json({ error: err.message }, { status: err.status || 500 });
    }
}

const createOrResumePayment = async (stripe, record, amount, gameId, userId) => {

    let paymentIntent = null;

    // אם כבר קיים PaymentIntent
    if (record.transactionId) {
        paymentIntent = await stripe.paymentIntents.retrieve(
            record.transactionId
        );

        // התשלום עדיין בעיבוד
        if (paymentIntent.status === 'processing') {
            return { processing: true };
        }

        console.log('paymentIntent: ', paymentIntent);
        // התשלום כבר הצליח
        if (paymentIntent.status === 'succeeded') {
            return { processing: true };
        }

        // אפשר להמשיך להשתמש בתשלום הקיים
        if (
            ['requires_payment_method', 'requires_action', 'requires_confirmation']
                .includes(paymentIntent.status) &&
            paymentIntent.amount === amount
        ) {
            return {
                clientSecret: paymentIntent.client_secret
            };
        }

        // אם המחיר השתנה או שהתשלום בוטל,
        // נצטרך ליצור PaymentIntent חדש.
    }

    // יצירת PaymentIntent חדש
    const newIntent = await stripe.paymentIntents.create(
        {
            amount,
            currency: 'usd',
            automatic_payment_methods: {
                enabled: true
            },
            metadata: {
                userId: String(userId),
                gameId: String(gameId),
                purchaseId: String(record.id)
            }
        },
    );

    // שמירת מזהה התשלום החדש
    await PurchaseService.updateTransactionId(
        record.id,
        newIntent.id
    );

    return {
        clientSecret: newIntent.client_secret
    };
};