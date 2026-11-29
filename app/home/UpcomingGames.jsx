import { SectionHeader, EmptySection, Reveal } from "./page.jsx";
import { Sparkles, Tag } from "lucide-react";
import Link from "next/link";
import FormatDate from "../Component/FormatDate/FormatDate.jsx";

export default function UpcomingGames({ upcomingGames = [] }) {

    return (
        <section id="arena" className="border-y border-white/10 bg-[linear-gradient(135deg,#10151f,#082f49_48%,#16121f)] py-20 md:py-28">
            <div className="mx-auto max-w-5xl px-5 md:px-8">
                <SectionHeader
                    eyebrow="Coming next"
                    title="Come back for the games that are almost ready."
                    text="See what is on the way, check the release window, and jump into each game page when you want the details."
                    align="center"
                />

                <div className="mt-12">
                    {upcomingGames.length ? (
                        <UpcomingReleaseList games={upcomingGames} />
                    ) : (
                        <EmptySection
                            title="No upcoming games yet"
                            text="Games marked as coming soon in the database will show up here."
                        />
                    )}
                </div>
            </div>
        </section>
    );
}




// רשימת משחקים שמופיעה במדור של המשחקים הקרובים
function UpcomingReleaseList({ games }) {
    return (
        <Reveal>
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/80 backdrop-blur-xl shadow-2xl">
                {/* אזור גלילה פנימי שמגן על העיצוב גם אם יש עשרות משחקים */}
                <div className="max-h-[550px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
                    {games.map((game, index) => (
                        <Link
                            key={game?.title || index}
                            href={`/games/${game?.title}`}
                            className="group relative grid gap-4 border-t border-white/10 p-6 transition-all duration-300 first:border-t-0 hover:bg-zinc-900/50 md:grid-cols-[180px_1fr_auto] items-center"
                        >
                            {/* תאריך יציאה */}
                            <div className="bg-zinc-900/80 px-3 py-2 rounded-xl border border-white/5 w-fit">
                                <FormatDate releaseDate={game?.releaseDate} textColor="text-lime-300" />
                            </div>

                            {/* פרטי המשחק */}
                            <div>
                                <h3 className="text-xl font-black text-white group-hover:text-lime-300 transition-colors">
                                    {game?.title}
                                </h3>
                                <p className="mt-1 text-sm text-zinc-400 flex items-center gap-2">
                                    <Tag className="h-3.5 w-3.5 text-zinc-500" />
                                    {(game?.categories || []).slice(0, 2).join(" / ") || game?.status || "Coming Soon"}
                                </p>
                            </div>

                            {/* מחיר / תג */}
                            <div className="flex items-center gap-2 text-sm font-bold text-cyan-100 bg-cyan-950/30 px-4 py-2.5 rounded-xl border border-cyan-500/20 w-fit md:w-auto justify-center">
                                <Sparkles className="h-4 w-4 text-lime-300 animate-pulse" />
                                <span>{game?.price || "Free"}</span>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </Reveal>
    );
}

