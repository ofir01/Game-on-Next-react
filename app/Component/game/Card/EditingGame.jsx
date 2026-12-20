'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Edit2, Tag, Image as ImageIcon, Link2, DollarSign, Percent, Calendar, Activity, Clock, PlusCircle, Trash2, Gamepad2, } from 'lucide-react';
import Category from '../../Category/Category';
import { useCategories } from '../../../hooks/games/useCategories';
import { UpdateButton } from '../../ActionButton/ActionButton';



const InputField = ({ label, icon: Icon, type = 'text', ...props }) => (
    <div className="space-y-2">
        <label className="text-xs font-bold text-blue-400 uppercase tracking-wider ml-1 flex items-center gap-2">
            {Icon && <Icon size={14} />} {label}
        </label>
        <input
            type={type}
            className="w-full bg-slate-950/50 border border-slate-800 rounded-xl p-3 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm font-medium text-slate-200 placeholder:text-slate-700"
            {...props}
        />
    </div>
);


//בניית האובייקט שישלח
function buildFormState(game = null) {
    //במצב יצירה
    if (!game) {
        return {
            title: '',
            description: '',
            imageUrl: '',
            gameUrl: '',
            status: 'AVAILABLE',
            releaseDate: '',
            price: 0,
            discountPercentage: 0,
            discountUntil: '',
            categoryIds: [],
            imagesGallery: [''],
        };
    }
    //במצב עריכה
    return {
        id: game.id,
        title: game.title || '',
        description: game.description || '',
        imageUrl: game.imageUrl || '',
        gameUrl: game.gameUrl || '',
        status: game.status || 'AVAILABLE',
        releaseDate: formatDateForInput(game.releaseDate),
        price: game.price ?? 0,
        discountPercentage: game.discountPercentage ?? 0,
        discountUntil: formatDateTimeLocalForInput(game.discountUntil),
        categoryIds: game.categoryIds || [],
        imagesGallery: game.imagesGallery?.length > 0 ? game.imagesGallery : [''],
    };
}

function formatDateForInput(value) {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
}

function formatDateTimeLocalForInput(value) {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    // התאמה לזמן מקומי עבור datetime-local
    const offsetMs = d.getTimezoneOffset() * 60 * 1000;
    return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function EditingGame({
    game = null,
    mode = game ? 'edit' : 'create',
    Mutation,
}) {
    const isEditMode = mode === 'edit';

    const { data: categories, isLoading: isLoadingCategories, isError: isCategoriesError, error: categoriesError } = useCategories();

    const [submitStatus, setSubmitStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formState, setFormState] = useState(() => buildFormState(game));
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    useEffect(() => {
        if (isEditMode && game) {
            setFormState(buildFormState(game));
        }
    }, [game, isEditMode]);

    const openModal = () => {
        setFormState(buildFormState(game));
        setSubmitStatus('idle');
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSubmitStatus('idle');
        if (!isEditMode) {
            setFormState(buildFormState(null));
        }
    };

    //פעולה לבחירת קטגוריות
    const toggleCategory = (categoryId) => {
        setFormState((prev) => {
            const exists = prev.categoryIds.includes(categoryId);
            return {
                ...prev,
                categoryIds: exists
                    ? prev.categoryIds.filter((id) => id !== categoryId)
                    : [...prev.categoryIds, categoryId],
            };
        });
    };

    const handleGalleryChange = (index, value) => {
        setFormState((prev) => {
            const nextGallery = [...prev.imagesGallery];
            nextGallery[index] = value;
            return { ...prev, imagesGallery: nextGallery };
        });
    };

    const addGalleryField = () => {
        setFormState((prev) => ({
            ...prev,
            imagesGallery: [...prev.imagesGallery, ''],
        }));
    };

    const removeGalleryField = (index) => {
        setFormState((prev) => ({
            ...prev,
            imagesGallery: prev.imagesGallery.filter((_, i) => i !== index),
        }));
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();

        if (formState.categoryIds.length === 0) {
            alert('Please select at least one category');
            return;
        }

        setSubmitStatus('loading');
        try {
            const normalizedPayload = {
                ...formState,
                releaseDate: formState.releaseDate
                    ? new Date(formState.releaseDate).toISOString()
                    : null,
                discountUntil: formState.discountUntil
                    ? new Date(formState.discountUntil).toISOString()
                    : null,
            };

            await Mutation?.mutateAsync(normalizedPayload);
            setSubmitStatus('success');

            if (!isEditMode) {
                setFormState(buildFormState(null));
            }

            setTimeout(() => {
                setSubmitStatus('idle');
            }, 1200);
        } catch {
            setSubmitStatus('error');
        }
    };

    const formBody = (
        <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* עמודה 1: מדיה ונתיבים */}
                <div className="space-y-6 bg-slate-950/30 p-6 rounded-2xl border border-slate-800/50">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
                        <ImageIcon size={18} className="text-cyan-400" /> מדיה ונתיבים
                    </h3>

                    <div className="aspect-video w-full bg-slate-950 rounded-xl border border-slate-700/50 overflow-hidden relative group shadow-inner">
                        <img
                            src={formState.imageUrl || 'https://via.placeholder.com/400x225?text=No+Image'}
                            alt="Preview"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            onError={(e) => {
                                e.currentTarget.src = 'https://via.placeholder.com/400x225?text=No+Image';
                            }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                            <span className="text-xs text-slate-300 font-medium">תצוגה מקדימה</span>
                        </div>
                    </div>

                    <InputField
                        label="נתיב תמונה (Image URL)"
                        icon={ImageIcon}
                        placeholder="https://image-host.com/game-cover.jpg"
                        value={formState.imageUrl}
                        onChange={(e) => setFormState({ ...formState, imageUrl: e.target.value })}
                        dir="ltr"
                    />

                    <InputField
                        label="נתיב הפעלה (Game URL)"
                        icon={Link2}
                        placeholder="https://play-link.com/game-start"
                        value={formState.gameUrl}
                        onChange={(e) => setFormState({ ...formState, gameUrl: e.target.value })}
                        dir="ltr"
                    />

                    <div className="space-y-3 pt-2 border-t border-slate-800/70">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-blue-400 uppercase tracking-wider ml-1 flex items-center gap-2">
                                <ImageIcon size={14} /> גלריית תמונות (Gallery)
                            </label>
                            <button
                                type="button"
                                onClick={addGalleryField}
                                className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
                            >
                                + הוסף תמונה
                            </button>
                        </div>

                        {formState?.imagesGallery?.map((url, index) => (
                            <div key={index} className="flex items-center gap-2">
                                <input
                                    type="text"
                                    dir="ltr"
                                    placeholder={`https://image-host.com/screenshot-${index + 1}.jpg`}
                                    className="w-full bg-slate-950/50 border border-slate-800 rounded-xl p-3 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm font-medium text-slate-200 placeholder:text-slate-700"
                                    value={url}
                                    onChange={(e) => handleGalleryChange(index, e.target.value)}
                                />
                                {formState.imagesGallery.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => removeGalleryField(index)}
                                        aria-label="הסר תמונה"
                                        className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 transition-all flex items-center justify-center shrink-0"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* עמודה 2: פרטים כלליים */}
                <div className="space-y-6 bg-slate-950/30 p-6 rounded-2xl border border-slate-800/50">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
                        <Activity size={18} className="text-purple-400" /> פרטים כלליים
                    </h3>

                    <InputField
                        label="שם המשחק"
                        icon={Edit2}
                        required
                        placeholder="Enter game name..."
                        value={formState.title}
                        onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                    />

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-blue-400 uppercase tracking-wider ml-1 flex items-center gap-2">
                            <Edit2 size={14} /> תיאור
                        </label>
                        <textarea
                            rows={5}
                            placeholder="Describe the gameplay, lore, and features..."
                            className="w-full bg-slate-950/50 border border-slate-800 rounded-xl p-4 outline-none resize-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-slate-300 text-sm leading-relaxed placeholder:text-slate-700"
                            value={formState.description}
                            onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-blue-400 uppercase tracking-wider ml-1 flex items-center gap-2">
                                <Activity size={14} /> סטטוס
                            </label>
                            <select
                                className="w-full bg-slate-950/50 border border-slate-800 rounded-xl p-3 outline-none focus:border-blue-500 transition-all text-sm font-medium text-slate-200"
                                value={formState.status}
                                onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                            >
                                <option value="AVAILABLE">זמין לשחק</option>
                                <option value="COMING SOON">בקרוב</option>
                                <option value="BETA">גרסת בטא</option>
                                <option value="OUT OF STOCK">לא זמין</option>
                            </select>
                        </div>

                        <InputField
                            label="תאריך שחרור"
                            icon={Calendar}
                            type="date"
                            value={formState.releaseDate}
                            onChange={(e) => setFormState({ ...formState, releaseDate: e.target.value })}
                        />
                    </div>
                </div>

                {/* עמודה 3: תמחור והנחות */}
                <div className="space-y-6 bg-slate-950/30 p-6 rounded-2xl border border-slate-800/50">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
                        <DollarSign size={18} className="text-emerald-400" /> תמחור והנחות
                    </h3>

                    <InputField
                        label="מחיר בסיס (₪)"
                        icon={DollarSign}
                        type="number"
                        step="0.01"
                        min="0"
                        value={formState.price}
                        onChange={(e) => setFormState({ ...formState, price: parseFloat(e.target.value) || 0 })}
                    />

                    <div className="relative p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 overflow-hidden">
                        <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/10 rounded-bl-full blur-2xl" />
                        <div className="space-y-4 relative z-10">
                            <InputField
                                label="אחוז הנחה (%)"
                                icon={Percent}
                                type="number"
                                min="0"
                                max="100"
                                value={formState.discountPercentage}
                                onChange={(e) =>
                                    setFormState({ ...formState, discountPercentage: parseInt(e.target.value, 10) || 0 })
                                }
                            />

                            <InputField
                                label="הנחה בתוקף עד"
                                icon={Clock}
                                type="datetime-local"
                                value={formState.discountUntil}
                                onChange={(e) => setFormState({ ...formState, discountUntil: e.target.value })}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* קטגוריות */}
            <div className="bg-slate-950/30 p-6 rounded-2xl border border-slate-800/50">
                <label className="flex items-center gap-2 text-sm font-bold text-indigo-400 uppercase tracking-wider mb-6 border-b border-slate-800 pb-3">
                    <Tag size={18} /> תיוג קטגוריות
                </label>
                <Category
                    categories={categories}
                    selectedCategories={formState.categoryIds}
                    onToggle={toggleCategory}
                    isLoading={isLoadingCategories}
                    isError={isCategoriesError}
                    error={categoriesError}
                    keys="id"
                    containerClassName="flex flex-row flex-wrap gap-3 items-center"
                    buttonClassName="gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 border inline-flex items-center justify-center cursor-pointer shadow-sm hover:shadow-md"
                    activeClassName="bg-indigo-600/90 border-indigo-500 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)] scale-[1.02]"
                    inactiveClassName="bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200 hover:bg-slate-800"
                    Icon={Tag}
                />
            </div>

            {!isEditMode && (
                <div className="p-6 bg-slate-950/80 border border-slate-800 rounded-2xl flex gap-4">
                    <UpdateButton
                        type="button"
                        onClick={handleSubmit}
                        icon={PlusCircle}
                        status={submitStatus}
                        idleText="פרסם משחק חדש"
                        loadingText="מפרסם משחק..."
                        successText="המשחק פורסם!"
                        errorText="שגיאה בשמירה, נסה שוב"
                        className="flex-1 py-4 text-lg tracking-wide"
                    />
                </div>
            )}
        </form>
    );

    const modalContent = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-700/50 w-full max-w-6xl rounded-3xl shadow-[0_0_80px_-15px_rgba(56,189,248,0.15)] overflow-hidden flex flex-col max-h-[95vh] relative">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50 blur-sm" />

                <div className="bg-slate-950/50 p-6 border-b border-slate-800/80 flex justify-between items-center shrink-0">
                    <h2 className="text-2xl font-black flex items-center gap-4 tracking-wide">
                        <div className="p-2.5 bg-blue-500/10 rounded-xl text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.2)]">
                            {isEditMode ? <Edit2 size={22} /> : <Gamepad2 size={22} />}
                        </div>
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-200 to-slate-400">
                            {isEditMode ? 'עריכת נתונים:' : 'הוספת משחק חדש'}
                        </span>
                        {isEditMode && <span className="text-white drop-shadow-md">{formState.title}</span>}
                    </h2>
                    <button
                        type="button"
                        onClick={closeModal}
                        className="p-2.5 bg-slate-800/50 hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded-full transition-all hover:scale-105 hover:rotate-90"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
                    {formBody}
                </div>

                <div className="p-6 bg-slate-950/80 border-t border-slate-800 flex gap-4 shrink-0 backdrop-blur-md">
                    <UpdateButton
                        type="button"
                        onClick={handleSubmit}
                        status={submitStatus}
                        idleText="שמור שינויים במערכת"
                        loadingText="שומר שינויים..."
                        successText="השינויים נשמרו!"
                        errorText="שגיאה בשמירה, נסה שוב"
                        className="flex-1 py-4 text-lg tracking-wide"
                    />

                    <button
                        type="button"
                        onClick={closeModal}
                        disabled={submitStatus === 'loading'}
                        className="px-10 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-white font-medium rounded-xl transition-all flex items-center justify-center disabled:opacity-50"
                    >
                        ביטול
                    </button>
                </div>
            </div>
        </div>
    );

    if (isEditMode) {
        return (
            <>
                <button
                    type="button"
                    onClick={openModal}
                    className="p-2.5 bg-slate-800/80 backdrop-blur-md hover:bg-cyan-600/20 text-cyan-400 hover:text-cyan-300 rounded-xl transition-all shadow-lg border border-cyan-500/20 hover:border-cyan-500/50 group"
                    title="Edit"
                >
                    <Edit2 size={18} className="group-hover:scale-110 transition-transform" />
                </button>
                {isMounted && isModalOpen && createPortal(modalContent, document.body)}
            </>
        );
    }

    return (
        <div className="min-h-screen bg-[#020617] text-slate-200 p-6 md:p-12">
            <div className="max-w-6xl mx-auto">{formBody}</div>
        </div>
    );
}