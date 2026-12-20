'use client';
import { useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import CheckoutModalBody  from './StripeCheckout.jsx';

//=========================================
// PurchaseButton - כפתור רכישה שמציג מודל תשלום
//=========================================
export default function PurchaseButton({ gamesData }) {
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);// מצב פתיחת מודל התשלום


  return (
    <>
      <button
        type="button"
        onClick={() => setIsCheckoutOpen(true)}
        className="relative px-10 py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-lg uppercase tracking-wider rounded-xl transition-all hover:scale-105 flex items-center gap-3 shadow-lg shadow-emerald-500/20 cursor-pointer"
      >
        <ShoppingCart className="w-6 h-6" />
        <span>רכוש עכשיו</span>
      </button>

      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-black/70 backdrop-blur-sm">
          <div className="flex min-h-full items-start justify-center p-4 pt-12 pb-8">
            <div className="w-full max-w-lg rounded-3xl bg-[#151822] p-6 border border-white/10 shadow-2xl overflow-x-hidden">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(false)}
                  className="text-gray-400 hover:text-white text-sm font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <CheckoutModalBody
                gameId={gamesData?.id}
                gameTitle={gamesData?.title}
                price={gamesData?.finalPrice}
                setIsCheckoutOpen={setIsCheckoutOpen}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}