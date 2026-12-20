'use client';

import React, { useRef, useEffect } from 'react';
import { Send, Pencil, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';

// 1. מערך / אובייקט הגדרות לכל סוג פעולה: אייקון, צבעים, אנימציה ומילים באנגלית
export const ACTION_CONFIGS = {
    create: {
        actionKey: 'create',
        icon: Send,
        idleIconAnimation: 'group-hover:-translate-x-0.5 group-hover:-translate-y-0.5',
        // צבע ראשי במצב idle כשהכפתור תקין
        idleClassName:
            'bg-purple-600 hover:bg-purple-500 text-white shadow-[0_0_25px_rgba(147,51,234,0.35)] hover:scale-[1.02] active:scale-[0.98]',
        // ללא צבע רקע ייעודי בזמן טעינה
        loadingClassName:
            'bg-transparent border border-white/20 text-white cursor-wait',
        successClassName:
            'bg-emerald-500 text-white shadow-[0_0_30px_rgba(16,185,129,0.4)]',
        errorClassName:
            'bg-red-500 text-white shadow-[0_0_25px_rgba(239,68,68,0.35)]',
        invalidClassName:
            'bg-slate-800 text-slate-500 cursor-not-allowed',
        labels: {
            idle: 'CREATE',
            invalid: 'FILL REQUIRED FIELDS',
            loading: 'CREATING...',
            success: 'CREATED SUCCESSFULLY',
            error: 'CREATE FAILED. RETRY',
        },
    },
    update: {
        actionKey: 'update',
        icon: Pencil,
        idleIconAnimation: 'group-hover:rotate-12 group-hover:scale-110',
        idleClassName:
            'bg-purple-600 hover:bg-purple-500 text-white shadow-[0_0_25px_rgba(147,51,234,0.35)] hover:scale-[1.02] active:scale-[0.98]',
        loadingClassName:
            'bg-transparent border border-white/20 text-white cursor-wait',
        successClassName:
            'bg-emerald-500 text-white shadow-[0_0_30px_rgba(16,185,129,0.4)]',
        errorClassName:
            'bg-red-500 text-white shadow-[0_0_25px_rgba(239,68,68,0.35)]',
        invalidClassName:
            'bg-slate-800 text-slate-500 cursor-not-allowed',
        labels: {
            idle: 'UPDATE',
            invalid: 'FILL REQUIRED FIELDS',
            loading: 'UPDATING...',
            success: 'UPDATED SUCCESSFULLY',
            error: 'UPDATE FAILED. RETRY',
        },
    },
    delete: {
        actionKey: 'delete',
        icon: Trash2,
        idleIconAnimation: 'group-hover:scale-110 group-hover:-rotate-6',
        idleClassName:
            'bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_25px_rgba(225,29,72,0.35)] hover:scale-[1.02] active:scale-[0.98]',
        loadingClassName:
            'bg-transparent border border-white/20 text-white cursor-wait',
        successClassName:
            'bg-emerald-500 text-white shadow-[0_0_30px_rgba(16,185,129,0.4)]',
        errorClassName:
            'bg-red-700 text-white shadow-[0_0_25px_rgba(185,28,28,0.4)]',
        invalidClassName:
            'bg-slate-800 text-slate-500 cursor-not-allowed',
        labels: {
            idle: 'DELETE',
            invalid: 'SELECT ITEM FIRST',
            loading: 'DELETING...',
            success: 'DELETED SUCCESSFULLY',
            error: 'DELETE FAILED. RETRY',
        },
    },
};

// מערך מסודר אם תרצה לבצע עליו map / חיפוש / הצגה
export const ACTION_CONFIG_LIST = Object.values(ACTION_CONFIGS);

// 2. פעולה פנימית שבודקת האם הפעולה בטעינה או כבר בוצעה/נחסמה
export function checkActionState(status, isValid = true, isSubmittingLock = false) {
    const isLoading = status === 'loading' || status === 'pending';
    const isCompleted = status === 'success';
    const isError = status === 'error';
    const isBlocked = isLoading || isCompleted || !isValid || isSubmittingLock;

    return {
        isLoading,
        isCompleted,
        isError,
        isBlocked,
    };
}

export default function ActionButton({
    type = 'button',
    action = 'create', // 'create' | 'update' | 'delete'
    onClick,
    status = 'idle', // 'idle' | 'loading' | 'pending' | 'success' | 'error'
    isValid = true,
    idleText,
    invalidText,
    loadingText,
    successText,
    errorText,
    showShine = true,
    icon,
    idleClassName,
    successClassName,
    className = '',
    children,
}) {
    const config = ACTION_CONFIGS[action] || ACTION_CONFIGS.create;

    // מנעול נוסף ברמת ה-ref למניעת לחיצה כפולה מהירה לפני שה-state מתעדכן
    const lockRef = useRef(false);

    useEffect(() => {
        const normalized = status === 'loading' || status === 'pending';
        if (!normalized) {
            lockRef.current = false;
        }
    }, [status]);

    const { isLoading, isCompleted, isError, isBlocked } = checkActionState(
        status,
        isValid,
        lockRef.current
    );

    const IconComponent = icon || config.icon;
    const resolvedIdleClass = idleClassName || config.idleClassName;
    const resolvedSuccessClass = successClassName || config.successClassName;

    const handleButtonClick = async (e) => {
        if (isBlocked || lockRef.current) {
            e.preventDefault();
            return;
        }

        lockRef.current = true;
        try {
            await onClick?.(e);
        } finally {
            // אם הפעולה לא עברה למצב טעינה ב-status חיצוני, שחרר נעילה מיידית
            if (status !== 'loading' && status !== 'pending') {
                lockRef.current = false;
            }
        }
    };

    const getStyleClasses = () => {
        if (!isValid && !isLoading && !isCompleted && !isError) {
            return config.invalidClassName;
        }
        if (isCompleted) {
            return resolvedSuccessClass;
        }
        if (isError) {
            return config.errorClassName;
        }
        if (isLoading) {
            return `${config.loadingClassName} opacity-90`;
        }
        return `${resolvedIdleClass} cursor-pointer`;
    };

    const currentLabel = children
        ? children
        : isLoading
            ? loadingText || config.labels.loading
            : isCompleted
                ? successText || config.labels.success
                : isError
                    ? errorText || config.labels.error
                    : !isValid
                        ? invalidText || config.labels.invalid
                        : idleText || config.labels.idle;

    return (
        <button
            type={type}
            onClick={handleButtonClick}
            disabled={isBlocked}
            aria-busy={isLoading}
            className={`
                group relative w-full h-14 rounded-xl font-black text-sm sm:text-base tracking-wider uppercase
                overflow-hidden transition-all duration-300 flex items-center justify-center gap-2
                disabled:opacity-75 disabled:cursor-not-allowed
                ${getStyleClasses()}
                ${className}
            `}
        >
            {/* פס התקדמות תחתון בזמן טעינה */}
            {isLoading && (
                <span className="absolute bottom-0 right-0 h-1 w-full bg-white/20 overflow-hidden">
                    <span className="block h-full w-1/2 bg-white/90 animate-pulse" />
                </span>
            )}

            {/* אפקט ברק במצב רגיל ותקין */}
            {showShine && isValid && !isLoading && !isCompleted && !isError && (
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 ease-in-out group-hover:translate-x-full" />
            )}

            <span className="relative flex items-center justify-center gap-2">
                {!isLoading && !isCompleted && !isError && (
                    <>
                        <span>{currentLabel}</span>
                        <IconComponent
                            className={`w-5 h-5 shrink-0 transition-transform duration-300 ${
                                !isValid ? 'opacity-30' : config.idleIconAnimation
                            }`}
                        />
                    </>
                )}

                {isLoading && (
                    <>
                        <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                        <span>{currentLabel}</span>
                    </>
                )}

                {isCompleted && (
                    <>
                        <CheckCircle2 className="w-5 h-5 animate-bounce shrink-0" />
                        <span>{currentLabel}</span>
                    </>
                )}

                {isError && (
                    <>
                        <AlertTriangle className="w-5 h-5 animate-pulse shrink-0" />
                        <span>{currentLabel}</span>
                    </>
                )}
            </span>
        </button>
    );
}

// 3. כפתורים מוכנים לייבוא ישיר
export function CreateButton(props) {
    return <ActionButton action="create" {...props} />;
}

export function UpdateButton(props) {
    return <ActionButton action="update" {...props} />;
}

export function DeleteButton(props) {
    return <ActionButton action="delete" {...props} />;
}

