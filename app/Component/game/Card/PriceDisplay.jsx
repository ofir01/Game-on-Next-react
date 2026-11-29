
'use client';

// תגית מחיר חכמה שתומכת בהנחות (Industry Standard)
export default function PriceDisplay({ price, discount, isFree }) {
  if (isFree) return (
    <div className="flex items-center h-10">
      <span className="text-emerald-400 font-black tracking-tighter text-xl">FREE</span>
    </div>
  );

  const hasDiscount = discount && discount > 0;
  const finalPrice = hasDiscount ? price * (1 - discount / 100) : price;

  return (
    <div className="flex flex-col items-end justify-end h-10 leading-none">
      {hasDiscount ? (
        <span className="text-xs text-slate-500 line-through mb-1">
          ${Number(price).toFixed(2)}
        </span>
      ) : (
        /* שומר מקום ריק כשאין הנחה כדי שהגובה לא ישתנה */
        <div className="h-4" />
      )}
      <span
        className={`font-black text-xl tracking-tighter ${Number(finalPrice) === 0
          ? "text-green-400"
          : hasDiscount
            ? "text-cyan-400"
            : "text-white"
          }`}
      >
        {Number(finalPrice) === 0
          ? "FREE"
          : `$${Number(finalPrice).toFixed(2)}`}
      </span>
    </div>
  );
};