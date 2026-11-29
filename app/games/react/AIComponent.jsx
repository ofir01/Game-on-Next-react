"use client";

import { useState, useRef, useEffect } from 'react';
import { Play, Pause, X, GraduationCap, Video, AlertCircle } from 'lucide-react';
import { callLLM } from '../../../utils/GenerativeAI';
import { createPortal } from 'react-dom';

export default function AIComponent({
    gameName = "משחק כללי",
    gameState,
    showImageControls = false,
    handleImageUpload = () => { },
    availableGuides = []
}) {
    const [coachMessage, setCoachMessage] = useState("המאמן ממתין בסבלנות למהלכים שלך...");
    const [isLoading, setIsLoading] = useState(false);
    const [mounted, setMounted] = useState(false);
    const fileInputRef = useRef(null);


    // --- States עבור מודל ההדרכות והוידאו ---
    const [isGuidesOpen, setIsGuidesOpen] = useState(false);
    const [guidesList, setGuidesList] = useState([]);
    const [selectedGuide, setSelectedGuide] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);

    const videoRef = useRef(null);

    // אתחול המודל והוידאו עם הנתונים הראשוניים
    useEffect(() => {
        setMounted(true);
        setGuidesList(availableGuides);
        if (availableGuides.length > 0) setSelectedGuide(availableGuides[0]);
    }, [availableGuides]);

    const handleAskCoach = async () => {
        setIsLoading(true);
        setCoachMessage("המאמן מנתח את המצב...");

        // מעבירים גם את שם המשחק וגם את מצב המשחק המעודכן
        const advice = await getCoachAdvice(gameName, gameState);

        if (advice) {
            setCoachMessage(advice);
        } else {
            setCoachMessage("המאמן יצא להפסקת קפה, תסתדר לבד.");
        }
        setIsLoading(false);
    };

    // טיפול בבחירת הדרכה חדשה ועצירת הוידאו הקודם מיידית
    const handleSelectGuide = (guide) => {
        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
        }
        setIsPlaying(false);
        setCurrentTime(0);
        setSelectedGuide(guide);
    };

    // שליטה בניגון הוידאו
    const togglePlay = () => {
        if (!videoRef.current) return;
        if (isPlaying) {
            videoRef.current.pause();
        } else {
            videoRef.current.play();
        }
        setIsPlaying(!isPlaying);
    };

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            setCurrentTime(videoRef.current.currentTime);
        }
    };

    const handleLoadedMetadata = () => {
        if (videoRef.current) {
            setDuration(videoRef.current.duration);
        }
    };

    // אפשרות גרירה (Seeking) בבר הוידאו
    const handleSeek = (e) => {
        const newTime = parseFloat(e.target.value);
        setCurrentTime(newTime);
        if (videoRef.current) {
            videoRef.current.currentTime = newTime;
        }
    };

    // תוכן המודל (חלון ההדרכות)
    const guidesModalContent = isGuidesOpen && mounted ? createPortal(
        <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4" dir="rtl">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[85vh]">

                {/* צד ימין: רשימת הסרטונים והתמונות (GIF) */}
                <div className="w-full md:w-1/3 bg-slate-950/60 p-5 border-l border-slate-800 flex flex-col gap-3 overflow-y-auto">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <h3 className="text-white font-bold text-lg flex items-center gap-2">
                            <GraduationCap className="text-amber-400" size={22} />
                            <span>סרטוני הדרכה</span>
                        </h3>
                        <button
                            onClick={() => {
                                if (videoRef.current) videoRef.current.pause();
                                setIsGuidesOpen(false);
                            }}
                            className="md:hidden text-slate-400 hover:text-white p-1"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex flex-col gap-3 mt-2">
                        {guidesList.map((guide) => (
                            <div
                                key={guide.id}
                                onClick={() => handleSelectGuide(guide)}
                                className={`group cursor-pointer p-3 rounded-2xl border transition-all flex items-center gap-3 ${selectedGuide?.id === guide.id ? 'bg-indigo-600/20 border-indigo-500 shadow-lg' : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'}`}
                            >
                                <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-800 shrink-0 border border-slate-700 relative">
                                    <img
                                        src={guide.gifUrl}
                                        alt={guide.title}
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                                    />
                                </div>
                                <div className="flex flex-col flex-1">
                                    <span className="text-white font-semibold text-sm line-clamp-2">{guide.title}</span>
                                    <span className="text-slate-400 text-xs mt-1 flex items-center gap-1">
                                        <Video size={12} /> צפה בהדרכה
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* צד שמאל: נגן הוידאו המתקדם */}
                <div className="flex-1 p-6 flex flex-col justify-between bg-slate-900">
                    <div className="flex items-center justify-between mb-4">
                        <h4 className="text-xl font-bold text-slate-100">
                            {selectedGuide ? selectedGuide.title : "בחר הדרכה מהרשימה"}
                        </h4>
                        <button
                            onClick={() => {
                                if (videoRef.current) videoRef.current.pause();
                                setIsGuidesOpen(false);
                            }}
                            className="hidden md:flex p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* אזור הוידאו */}
                    <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-inner border border-slate-800 flex items-center justify-center">
                        {selectedGuide ? (
                            <video
                                ref={videoRef}
                                src={selectedGuide.videoUrl}
                                onTimeUpdate={handleTimeUpdate}
                                onLoadedMetadata={handleLoadedMetadata}
                                onEnded={() => setIsPlaying(false)}
                                className="w-full h-full object-contain cursor-pointer"
                                onClick={togglePlay}
                            />
                        ) : (
                            <div className="flex flex-col items-center gap-2 text-slate-500">
                                <AlertCircle size={28} />
                                <p>בחר סרטון לצפייה</p>
                            </div>
                        )}
                    </div>

                    {/* בקרות נגן (נגן/השהה + בר התקדמות גרירה) */}
                    {selectedGuide && (
                        <div className="flex flex-col gap-3 mt-4 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={togglePlay}
                                    className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow transition-all shrink-0"
                                >
                                    {isPlaying ? <Pause size={18} /> : <Play size={18} className="mr-0.5" />}
                                </button>

                                {/* בר התקדמות גרירה (Range Slider) להעברה קדימה ואחורה */}
                                <input
                                    type="range"
                                    min={0}
                                    max={duration || 100}
                                    value={currentTime}
                                    onChange={handleSeek}
                                    className="flex-1 accent-indigo-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
                                />
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>,
        document.body
    ) : null;

    return (
        <div className="w-full flex flex-col gap-4 text-right" dir="rtl">

            {/* שורת העלאת תמונה וכפתור הדרכות - מוצגת רק אם התנאי showImageControls הוא true */}
            {showImageControls && (
                <div className="flex flex-col sm:flex-row items-center gap-4 w-full">
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        ref={fileInputRef}
                        id="image-upload-ai"
                    />
                    <label
                        htmlFor="image-upload-ai"
                        className="w-full sm:w-auto px-6 py-3 bg-slate-800/90 hover:bg-slate-700 cursor-pointer text-white font-semibold rounded-xl transition-all border border-slate-700 shadow-md flex justify-center items-center gap-2 text-base select-none"
                    >
                        <span>העלה תמונה אישית</span>
                        <span>📤</span>
                    </label>

                    <button
                        onClick={() => setIsGuidesOpen(true)}
                        className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 cursor-pointer text-white font-semibold rounded-xl transition-all border border-amber-500/50 shadow-md flex justify-center items-center gap-2 text-base select-none"
                    >
                        <span>🎓 הדרכות וסרטונים</span>
                    </button>
                </div>
            )}

            {/* שורת מאמן ה-AI */}
            <div className="flex flex-col md:flex-row items-center gap-4 bg-slate-900/60 p-3 md:p-4 rounded-xl border border-slate-700/60 w-full shadow-inner">
                <button
                    onClick={handleAskCoach}
                    disabled={isLoading}
                    className="w-full md:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-70 text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 whitespace-nowrap text-base md:text-lg shrink-0"
                >
                    {isLoading ? "חושב..." : "מאמן ה-AI 💡"}
                </button>
                <div className="flex-1 text-slate-300 font-medium italic min-h-[44px] flex items-center px-2 text-center md:text-right text-sm md:text-base leading-relaxed">
                    {coachMessage}
                </div>
            </div>

            {/* הצגת המודל דרך הפורטל (מעל הכל בדף) */}
            {guidesModalContent}
        </div>
    );
}

// פונקציה חכמה למאמן שמקבלת גם את שם המשחק וגם את מצב המשחק המעודכן
async function getCoachAdvice(gameName, gameState) {
    const prompt = `
    אתה מאמן קשוח, ציני אבל משעשע של שחקן שמשחק כרגע ב-"${gameName}".
    
    הנה המצב הנוכחי של המשחק (מוצג כאובייקט נתונים):
    ${JSON.stringify(gameState, null, 2)}
    
    הוראות למאמן:
    1. נתח את הנתונים כדי להבין את מצב השחקן. (למשל: חפש משתנים כמו מהלכים, תורים, פגיעות, מצב ניצחון/הפסד וכו').
    2. תן לו משפט אחד קצר (עד 12 מילים) בעברית שמתייחס ישירות וספציפית לביצועים שלו לפי הנתונים.
    3. אם הנתונים מראים שהוא עדיין לא עשה אף מהלך (למשל 0 תורים או 0 מהלכים) - תן לו עקיצה שתדרבן אותו להתחיל לשחק.
    4. אם הנתונים מראים שהוא מצליח יפה - תפרגן אבל עם עקיצה קטנה.
    5. אם הוא מנחש גרוע או עושה המון מהלכים - תרד עליו בצורה מצחיקה.
    `;

    return await callLLM(prompt, {
        responseMimeType: 'text/plain',
        temperature: 0.9,
        maxOutputTokens: 100
    });
}