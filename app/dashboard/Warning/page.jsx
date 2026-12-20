"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, LoaderCircle, Mail, AlertCircle } from "lucide-react";
import { useWarning } from "../../hooks/user/useWarning";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function normalizeEmail(value) {
    if (typeof value !== "string") return "";
    return value.trim().toLowerCase();
}

function validateEmail(rawValue) {
    const cleaned = normalizeEmail(rawValue);

    if (!cleaned) {
        return "צריך להזין כתובת אימייל";
    }
    if (cleaned.length > 254) {
        return "כתובת האימייל ארוכה מדי";
    }
    if (!EMAIL_REGEX.test(cleaned)) {
        return "כתובת האימייל לא נראית תקינה (למשל: name@domain.com)";
    }
    return "";
}

export default function RemoveWarningButton({ email: initialEmail = "" }) {
    const { removeWarningMutation } = useWarning();

    const [email, setEmail] = useState(() => normalizeEmail(initialEmail));
    const [touched, setTouched] = useState(false);

    const isSubmitting = Boolean(removeWarningMutation?.isPending);

    const validationError = useMemo(() => validateEmail(email), [email]);
    const isEmailValid = validationError === "";

    const handleRemoveWarning = async () => {
        setTouched(true);

        const normalized = normalizeEmail(email);
        const currentError = validateEmail(normalized);

        if (currentError) {
            alert(currentError);
            return;
        }

        const confirmed = confirm(
            `להסיר אזהרה אחת עבור ${normalized} ולהוריד את החסימה אם קיימת?`
        );
        if (!confirmed) return;

        await removeWarningMutation.mutateAsync(normalized);
        setEmail("");
        setTouched(false);
    };

    const showError = touched && !isEmailValid;

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-slate-900/70 backdrop-blur-md p-5 shadow-xl shadow-black/30 space-y-4"
            dir="rtl"
        >
            <div className="space-y-1.5">
                <label
                    htmlFor="warning-target-email"
                    className="block text-sm font-semibold text-slate-100"
                >
                    אימייל המשתמש להורדת אזהרה
                </label>

                <div className="relative flex items-center">
                    <Mail className="w-4 h-4 text-violet-400 absolute right-3.5 pointer-events-none" />
                    <input
                        id="warning-target-email"
                        type="email"
                        dir="ltr"
                        inputMode="email"
                        autoComplete="email"
                        value={email}
                        disabled={isSubmitting}
                        placeholder="user@example.com"
                        onChange={(e) => setEmail(e.target.value)}
                        onBlur={() => {
                            setEmail((prev) => normalizeEmail(prev));
                            setTouched(true);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !isSubmitting) {
                                e.preventDefault();
                                handleRemoveWarning();
                            }
                        }}
                        aria-invalid={showError}
                        aria-describedby={showError ? "warning-email-error" : undefined}
                        className={`
                            w-full pr-10 pl-4 py-2.5 rounded-xl bg-slate-950/90 text-white text-left
                            border transition-all duration-200 outline-none
                            disabled:opacity-50 disabled:cursor-not-allowed
                            ${
                                showError
                                    ? "border-rose-500/80 focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
                                    : "border-slate-800 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                            }
                        `}
                    />
                </div>

                {showError && (
                    <motion.p
                        id="warning-email-error"
                        role="alert"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-1.5 text-xs text-rose-400 pt-0.5"
                    >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{validationError}</span>
                    </motion.p>
                )}
            </div>

            <motion.button
                type="button"
                onClick={handleRemoveWarning}
                disabled={isSubmitting || !isEmailValid}
                whileHover={!isSubmitting && isEmailValid ? { scale: 1.015, y: -1 } : {}}
                whileTap={!isSubmitting && isEmailValid ? { scale: 0.97, y: 0 } : {}}
                className={`
                    relative w-full flex items-center justify-center gap-2
                    rounded-xl px-5 py-3 font-semibold text-white
                    transition-all duration-300 overflow-hidden select-none
                    ${
                        isSubmitting || !isEmailValid
                            ? "bg-slate-800 text-slate-400 border border-slate-700/70 cursor-not-allowed"
                            : "bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 shadow-lg shadow-violet-600/25 cursor-pointer"
                    }
                `}
            >
                {isSubmitting && (
                    <motion.div
                        aria-hidden="true"
                        initial={{ x: "-120%" }}
                        animate={{ x: "220%" }}
                        transition={{
                            repeat: Infinity,
                            duration: 1.15,
                            ease: "easeInOut",
                        }}
                        className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none"
                    />
                )}

                <AnimatePresence mode="wait">
                    {isSubmitting ? (
                        <motion.span
                            key="loading"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.16 }}
                            className="relative z-10 flex items-center gap-2"
                        >
                            <LoaderCircle className="w-5 h-5 animate-spin text-violet-200" />
                            <span>מוריד אזהרה...</span>
                        </motion.span>
                    ) : (
                        <motion.span
                            key="idle"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.16 }}
                            className="relative z-10 flex items-center gap-2"
                        >
                            <ShieldCheck className="w-5 h-5" />
                            <span>הורד אזהרה למשתמש</span>
                        </motion.span>
                    )}
                </AnimatePresence>
            </motion.button>
        </motion.div>
    );
}