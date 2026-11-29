'use client';

import React from 'react';
import { Send, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function ActionButton({
    type = 'button',
    onClick,
    status = 'idle', // 'idle' | 'loading' | 'success' | 'error'
    isValid = true,
    idleText = 'שדר נתונים',
    invalidText = 'השלם פרטים',
    loadingText = 'יוצר קשר עם השרת...',
    successText = 'QUEST COMPLETED!',
    errorText = 'החיבור נכשל. נסה שוב.',
    showShine = true,
    icon: Icon = Send,
    idleClassName = 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white hover:shadow-[0_0_40px_rgba(168,85,247,0.4)] hover:scale-[1.02] active:scale-[0.98]',
    successClassName = 'bg-green-500 text-white shadow-[0_0_30px_rgba(34,197,94,0.4)]',
    className = '',
    children,
}) {
    const isBlocked = status === 'loading' || status === 'success' || !isValid;

    const getStyleClasses = () => {
        if (!isValid && status === 'idle') {
            return 'bg-slate-800 text-slate-500 cursor-not-allowed';
        }
        if (status === 'success') {
            return successClassName;
        }
        if (status === 'error') {
            return 'bg-red-500 text-white shadow-[0_0_25px_rgba(239,68,68,0.35)]';
        }
        if (status === 'loading') {
            return `${idleClassName} opacity-90 cursor-wait`;
        }
        return `${idleClassName} cursor-pointer`;
    };

    const currentLabel = children
        ? children
        : status === 'loading'
            ? loadingText
            : status === 'success'
                ? successText
                : status === 'error'
                    ? errorText
                    : !isValid
                        ? invalidText
                        : idleText;

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={isBlocked}
            className={`
                group relative w-full h-14 rounded-xl font-black text-sm sm:text-base tracking-wider uppercase
                overflow-hidden transition-all duration-300 flex items-center justify-center gap-2
                disabled:opacity-75 disabled:cursor-not-allowed
                ${getStyleClasses()}
                ${className}
            `}
        >
            {status === 'loading' && (
                <span className="absolute bottom-0 right-0 h-1 w-full bg-white/20 overflow-hidden">
                    <span className="block h-full w-1/2 bg-white/80 animate-pulse" />
                </span>
            )}

            {showShine && isValid && status === 'idle' && (
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 ease-in-out group-hover:translate-x-full" />
            )}

            <span className="relative flex items-center justify-center gap-2">
                {status === 'idle' && (
                    <>
                        <span>{currentLabel}</span>
                        <Icon className={`w-5 h-5 shrink-0 transition-transform duration-300 ${!isValid ? 'opacity-30' : 'group-hover:-translate-x-0.5'}`} />
                    </>
                )}

                {status === 'loading' && (
                    <>
                        <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                        <span>{currentLabel}</span>
                    </>
                )}

                {status === 'success' && (
                    <>
                        <CheckCircle2 className="w-5 h-5 animate-bounce shrink-0" />
                        <span>{currentLabel}</span>
                    </>
                )}

                {status === 'error' && (
                    <>
                        <AlertTriangle className="w-5 h-5 animate-pulse shrink-0" />
                        <span>{currentLabel}</span>
                    </>
                )}
            </span>
        </button>
    );
}