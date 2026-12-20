'use client';

import { useState } from 'react';
import Category from '../../Component/Category/Category';
import { CheckCircle2 } from 'lucide-react';
import { useCategories, useCategoriesActions } from "../../hooks/games/useCategories";
import { CreateButton, UpdateButton, DeleteButton } from '../../Component/ActionButton/ActionButton';

export default function CategoriesManager() {
    const { data: categories = [], isLoading, isError, error } = useCategories(); // מערך של קטגוריות
    const { createCategory, deleteCategory, updateCategory } = useCategoriesActions(); // API לביצוע שינויים

    const [selectedCategory, setSelectedCategory] = useState(null); // בחירת קטגוריה
    const [newCategory, setNewCategory] = useState(''); // תיבת שם ליצירת קטגוריה חדשה
    const [editValue, setEditValue] = useState(''); // תיבת שם לעריכה

    // מוסיף ומוריד בחירה מתוך משתנה יחיד
    const handleToggle = (id) => {
        updateCategory.reset();
        deleteCategory.reset();

        setSelectedCategory((prev) => {
            if (prev === id) {
                setEditValue('');
                return null; // מאפשר ביטול בחירה
            }
            const cat = categories.find(c => c.id === id);
            if (cat) setEditValue(cat.name);

            return id;
        });
    };

    // בדיקת כפילויות אצל הלקוח (מתעלם מהקטגוריה הנבחרת בעת עריכה)
    function checkExists(name, ignoreId = null) {
        const exists = categories.some(
            c => c.id !== ignoreId && c.name.toLowerCase().trim() === name.toLowerCase().trim()
        );
        if (exists) {
            alert('Category already exists');
        }
        return exists;
    }

    // CREATE
    const handleCreate = async () => {
        const name = newCategory.trim();
        if (!name || checkExists(name)) return;

        try {
            await createCategory.mutateAsync(name); // שליחה לשרת
            setNewCategory('');
            setTimeout(() => createCategory.reset(), 1500);
        } catch (err) {
            // השגיאה מטופלת ב-api-client וב-status של המוטציה
        }
    };

    // UPDATE
    const handleUpdate = async () => {
        const name = editValue.trim();
        if (!selectedCategory || !name || checkExists(name, selectedCategory)) return;

        try {
            await updateCategory.mutateAsync({
                id: selectedCategory,
                name
            });

            setTimeout(() => {
                setSelectedCategory(null);
                setEditValue('');
                updateCategory.reset();
            }, 1200);
        } catch (err) {
            // משאיר את הפאנל פתוח כדי להציג את מצב השגיאה בכפתור
        }
    };

    // DELETE
    const handleDelete = async () => {
        if (!selectedCategory) return;

        try {
            await deleteCategory.mutateAsync(selectedCategory);

            setTimeout(() => {
                setSelectedCategory(null);
                setEditValue('');
                deleteCategory.reset();
            }, 1200);
        } catch (err) {
            // משאיר את הפאנל פתוח כדי להציג את מצב השגיאה בכפתור
        }
    };

    const isBusy =
        createCategory.status === 'pending' ||
        updateCategory.status === 'pending' ||
        deleteCategory.status === 'pending';

    const isEditValid = Boolean(selectedCategory) && Boolean(editValue.trim()) && !isBusy;
    const isDeleteValid = Boolean(selectedCategory) && !isBusy;
    const isCreateValid = Boolean(newCategory.trim()) && !isBusy;

    return (
        <div className="min-h-screen bg-[#050816] text-white p-6 flex justify-center">
            <div className="w-full max-w-5xl rounded-3xl border border-cyan-500/20 bg-white/5 backdrop-blur-2xl shadow-[0_0_50px_rgba(0,255,255,0.12)] overflow-hidden">

                {/* HEADER */}
                <div className="border-b border-white/10 px-8 py-6">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                        Categories Manager
                    </h1>

                    <p className="text-gray-400 text-sm mt-2">
                        Click to select, edit or delete categories.
                    </p>

                    <Category
                        categories={categories}
                        selectedCategories={selectedCategory ? [selectedCategory] : []}
                        onToggle={handleToggle}
                        isLoading={isLoading}
                        isError={isError}
                        error={error}
                        containerClassName="mt-4"
                        buttonClassName="px-3 py-1.5 text-xs rounded-full"
                        activeClassName="bg-cyan-500/20 border-cyan-500 text-cyan-400"
                        inactiveClassName="bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600"
                        Icon={CheckCircle2}
                    />
                </div>

                {/* BODY */}
                <div className="p-8 space-y-8">

                    {/* EDIT & DELETE */}
                    {selectedCategory && (
                        <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-6 space-y-4">
                            <h2 className="text-lg font-semibold text-cyan-300">
                                Edit Category
                            </h2>

                            <input
                                value={editValue}
                                onChange={(e) => {
                                    setEditValue(e.target.value);
                                    if (updateCategory.isError) updateCategory.reset();
                                }}
                                className="w-full px-4 py-3 rounded-xl bg-[#0b1225] border border-white/10 focus:border-cyan-400 outline-none"
                            />

                            <div className="flex gap-3">
                                <UpdateButton
                                    onClick={handleUpdate}
                                    status={updateCategory.status}
                                    isValid={isEditValid}
                                />

                                <DeleteButton
                                    onClick={handleDelete}
                                    status={deleteCategory.status}
                                    isValid={isDeleteValid}
                                />
                            </div>
                        </div>
                    )}

                    {/* CREATE */}
                    {!selectedCategory && (
                        <div className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-6 space-y-4">
                            <h2 className="text-lg font-semibold text-purple-300">
                                Create Category
                            </h2>

                            <div className="flex gap-3 items-center">
                                <input
                                    value={newCategory}
                                    onChange={(e) => {
                                        setNewCategory(e.target.value);
                                        if (createCategory.isError) createCategory.reset();
                                    }}
                                    className="flex-1 px-4 py-3 rounded-xl bg-[#0b1225] border border-white/10"
                                    placeholder="New category..."
                                />

                                <div className="w-48 shrink-0">
                                    <CreateButton
                                        onClick={handleCreate}
                                        status={createCategory.status}
                                        isValid={isCreateValid}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}