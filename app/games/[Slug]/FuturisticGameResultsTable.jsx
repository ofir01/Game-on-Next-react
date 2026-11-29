"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Crown, Medal, Trophy } from "lucide-react";

// מיפוי עיצוב לכל מקום בטבלה לפי הדירוג
const rankStyles = [
    {
        Icon: Crown,
        tone: "border-amber-300/45 bg-amber-300/15 text-amber-200",
        row: "from-amber-300/12",
    },
    {
        Icon: Trophy,
        tone: "border-slate-200/35 bg-slate-200/12 text-slate-100",
        row: "from-slate-200/10",
    },
    {
        Icon: Medal,
        tone: "border-orange-300/40 bg-orange-300/12 text-orange-200",
        row: "from-orange-300/10",
    },
];

// מערך עיצוב וצבעים לפי שם דרגת קושי
const difficultyStyles = [
    {
        name: "hard",
        label: "Hard",
        badge: "border-rose-400/35 bg-rose-500/15 text-rose-200 shadow-sm shadow-rose-500/10",
        dot: "bg-rose-400",
    },
    {
        name: "medium",
        label: "Medium",
        badge: "border-orange-400/35 bg-orange-500/15 text-orange-200 shadow-sm shadow-orange-500/10",
        dot: "bg-orange-400",
    },
    {
        name: "easy",
        label: "Easy",
        badge: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200 shadow-sm shadow-emerald-500/10",
        dot: "bg-emerald-400",
    },
];


// פונקציה שמחזירה את העיצוב המתאים לפי דרגת הקושי
const getDifficultyStyle = (difficulty) => {
    return (
        difficultyStyles.find((item) => item.name === difficulty) || {
            name: difficulty,
            label: difficulty,
            badge: "border-white/15 bg-white/8 text-white/70",
            dot: "bg-white/50",
        }
    );
};

export default function FuturisticGameResultsTable({ data = [], title, subtitle, isLoading, isError }) {

    // שימוש ב-useMemo כדי לחשב את העמודות רק כאשר הנתונים משתנים
    const columns = useMemo(() => {
        if (data.length === 0) return [];
        return Object.keys(data[0]).filter((key) => key);
    }, [data]);

    const isEmpty = !isLoading && data.length === 0;

    return (
        <aside
            className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#101722]/90 text-white shadow-2xl shadow-black/35"
            aria-label="Top Winners Table"
        >
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />

            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-4">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/10">
                            <Trophy className="h-4.5 w-4.5 text-cyan-200" />
                        </span>
                        <h2 className="text-base font-bold leading-tight">{title}</h2>
                    </div>
                    <p className="mt-1 text-xs text-white/55">{subtitle}</p>
                </div>

                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-white/65">
                    Top {data.length || 3}
                </span>
            </div>

            <div className="p-3">
                {isLoading ? (
                    <div className="space-y-2">
                        {[0, 1, 2].map((item) => (
                            <div key={item} className="h-14 animate-pulse rounded-xl bg-white/7" />
                        ))}
                    </div>
                ) : isError ? (
                    <div className="rounded-xl border border-red-300/20 bg-red-400/10 p-4 text-sm text-red-100">
                        Could not load winners.
                    </div>
                ) : isEmpty ? (
                    <div className="rounded-xl border border-dashed border-white/15 bg-white/5 p-4 text-center text-sm text-white/55">
                        No winning sessions yet.
                    </div>
                ) : (
                    <div className="overflow-x-auto">

                        {/* Table */}
                        <table className="w-full min-w-[360px] border-collapse text-left">
                            {/* Column Headers */}
                            <thead>
                                <tr className="text-[11px] uppercase text-white/45">
                                    <th className="w-12 px-2 pb-2 font-semibold">#</th>
                                    {columns.map((column) => (
                                        <th key={column} className="px-2 pb-2 font-semibold">
                                            {column}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody className="text-sm">
                                {data.map((row, index) => {
                                    const rank = rankStyles[index] || rankStyles[2];
                                    const Icon = rank.Icon;

                                    return (
                                        <motion.tr
                                            key={row.id ?? `${row.email}-${index}`}
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.06, duration: 0.25 }}
                                            className={`group border-t border-white/7 bg-gradient-to-r ${rank.row} to-transparent transition-colors duration-200 hover:bg-white/5`}
                                        >
                                            <td className="px-2 py-3 align-middle">
                                                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border ${rank.tone}`}>
                                                    <Icon className="h-4 w-4" />
                                                </span>
                                            </td>

                                            {columns.map((column, columnIndex) => {
                                                const value = row[column];
                                                if (column === "difficulty") {
                                                    const diffStyle = getDifficultyStyle(value);
                                                    return (
                                                        <td key={column} className="px-2 py-3 align-middle">
                                                            <span
                                                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${diffStyle.badge}`}
                                                            >
                                                                <span className={`h-1.5 w-1.5 rounded-full ${diffStyle.dot}`} />
                                                                {diffStyle.label}
                                                            </span>
                                                        </td>
                                                    );
                                                }


                                                {/* הצגת הנתונים בטבלה*/ }
                                                const displayValue =
                                                    value == null
                                                        ? "-"
                                                        : column === "durationSeconds"
                                                            ? `${value}s`
                                                            : String(value);

                                                const textClass =
                                                    column === "score"
                                                        ? "block truncate font-bold text-amber-300"
                                                        : columnIndex === 0
                                                            ? "block truncate font-semibold text-white"
                                                            : "block truncate font-mono text-white/75";

                                                return (
                                                    <td key={column} className="max-w-[160px] px-2 py-3 align-middle">
                                                        <span className={textClass}>{displayValue}</span>
                                                    </td>
                                                );
                                            })}
                                        </motion.tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </aside>
    );
}