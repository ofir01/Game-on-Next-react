'use client';
import { useEffect, useState, useRef } from 'react';
import { toast } from 'sonner'

import { Loader2 } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { usePurchaseGame } from '../../hooks/games/usePurchaseGame';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);


//=========================================
// 1. CheckoutForm - טופס התשלום של Stripe
//=========================================
function CheckoutForm({ gameId, gameTitle, price, PaymentSuccess }) {
  const stripe = useStripe();
  const elements = useElements();

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements || submitting) return;

    setSubmitting(true);
    setErrorMsg('');

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      });

      if (error) {
        setErrorMsg(error.message);
        setSubmitting(false);
        return;
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        await PaymentSuccess(gameId);
      } else {
        setSubmitting(false);
      }
    } catch (err) {
      setErrorMsg(err?.message);
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-full space-y-4 overflow-x-hidden" dir="ltr">
      <div className="flex items-center justify-between text-white font-bold pt-1">
        <span className="truncate pr-2">{gameTitle}</span>
        <span className="shrink-0">${Number(price).toFixed(2)}</span>
      </div>

      <PaymentElement />

      {errorMsg && <div className="text-red-400 text-sm font-semibold">{errorMsg}</div>}

      <button
        type="submit"
        disabled={!stripe || submitting}
        className="w-full py-3 rounded-xl font-bold bg-fuchsia-600 hover:bg-fuchsia-500 text-white disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2 transition-all"
      >
        {submitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Processing...</span>
          </>
        ) : (
          <span>Pay Now</span>
        )}
      </button>
    </form>
  );
}

//=========================================
// 2. CheckoutModalBody - גוף המודל של התשלום
//=========================================
export default function CheckoutModalBody({ gameId, gameTitle, price }) {
  const [clientSecret, setClientSecret] = useState('');
  const [loadError, setLoadError] = useState('');
  const { createPaymentStripe, PaymentSuccess } = usePurchaseGame();
  const requestedGameId = useRef(null);

  useEffect(() => {
    if (!gameId || requestedGameId.current === gameId) return;

    requestedGameId.current = gameId;

    const initPayment = async () => {
      try {
        setClientSecret('');
        setLoadError('');

        const data = await createPaymentStripe.mutateAsync({ gameId });

        if (data?.alreadyOwned) {
          return;
        }

        if (data?.clientSecret) {
          setClientSecret(data.clientSecret);
        } else {
          toast.success(JSON.stringify(data));
          setLoadError('Missing clientSecret from server');
        }
      } catch (err) {
        setLoadError(err?.message);
        requestedGameId.current = null;
      }
    };

    initPayment();

  }, [gameId]);

  if (loadError) {
    return <div className="text-red-400 text-sm p-2">{loadError}</div>;
  }

  if (!clientSecret) {
    return <div className="text-gray-400 text-sm p-2">Loading checkout...</div>;
  }

  return (
    <Elements
      key={clientSecret}
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: { theme: 'night' },
      }}
    >
      <CheckoutForm
        gameId={gameId}
        gameTitle={gameTitle}
        price={price}
        PaymentSuccess={PaymentSuccess}
      />
    </Elements>
  );
}