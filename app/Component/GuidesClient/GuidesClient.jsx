'use client';

import { useState } from 'react';
import { BookOpen, ArrowRight, Play, Sparkles, Layers } from 'lucide-react';

export default function GuidesDashboard({ initialGuides }) {
  const [selectedGuide, setSelectedGuide] = useState(null);

  const categories = initialGuides.reduce((acc, guide) => {
    acc[guide.category] = acc[guide.category] || [];
    acc[guide.category].push(guide);
    return acc;
  }, {});

  if (selectedGuide) {
    return (
      <div className="fixed inset-0 z-50 bg-gray-950 flex flex-col h-screen w-screen dir-rtl" dir="rtl">
        <header className="h-16 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-6 shadow-md">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSelectedGuide(null)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-800 text-gray-200 hover:bg-emerald-600 hover:text-white transition font-medium text-sm shadow-sm"
            >
              <ArrowRight className="w-4 h-4" />
              <span>חזרה לכל ההדרכות</span>
            </button>
            <div className="h-6 w-[1px] bg-gray-700" />
            <div>
              <span className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">{selectedGuide.category}</span>
              <h2 className="text-lg font-bold text-gray-100">{selectedGuide.title}</h2>
            </div>
          </div>
        </header>

        <div className="flex-1 w-full h-full bg-white">
          <iframe
            src={selectedGuide.url}
            title={selectedGuide.title}
            className="w-full h-full border-none"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-8 dir-rtl font-sans" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-12">
        
        <div className="border-b border-gray-800 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
              <Sparkles className="w-8 h-8 text-emerald-400" />
              <span>מרכז ההדרכות והמצגות</span>
            </h1>
            <p className="text-gray-400 mt-1">בחר נושא והתחל לצפות במצגת אינטראקטיבית מלאה</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 px-4 py-2.5 rounded-xl text-sm text-gray-300 flex items-center gap-2 shadow-inner">
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>סה"כ {initialGuides.length} הדרכות זמינות</span>
          </div>
        </div>

        {initialGuides.length === 0 ? (
          <div className="text-center py-20 bg-gray-900/50 rounded-2xl border border-gray-800">
            <BookOpen className="w-16 h-16 mx-auto text-gray-600 mb-4 animate-bounce" />
            <h3 className="text-xl font-bold text-gray-300">אין הדרכות זמינות כרגע</h3>
            <p className="text-gray-500 mt-2">הוסף קבצי HTML לתיקיית <code className="text-emerald-400">public/guides</code> כדי לראות אותם כאן.</p>
          </div>
        ) : (
          Object.entries(categories).map(([categoryName, guides]) => (
            <div key={categoryName} className="space-y-4">
              <h2 className="text-xl font-bold text-emerald-400 capitalize flex items-center gap-2">
                <span>📂</span>
                <span>{categoryName}</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {guides.map((guide) => (
                  <div
                    key={guide.id}
                    onClick={() => setSelectedGuide(guide)}
                    className="group relative bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden hover:border-emerald-500/50 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-2xl hover:-translate-y-1.5 flex flex-col justify-between"
                  >
                    {/* אזור התמונה המקדימה (אם קיימת) */}
                    <div className="relative h-40 w-full bg-gray-800 overflow-hidden border-b border-gray-800">
                      {guide.thumbnailUrl ? (
                        <img
                          src={guide.thumbnailUrl}
                          alt={guide.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        // ברירת מחדל אם אין תמונה - רקע גרדיאנט עם אייקון
                        <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                          <BookOpen className="w-10 h-10 text-emerald-500/40 group-hover:scale-110 transition-transform" />
                        </div>
                      )}
                      <span className="absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-950/80 backdrop-blur-md text-emerald-300 border border-emerald-800/50">
                        {guide.category}
                      </span>
                    </div>

                    {/* תוכן הכרטיס */}
                    <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                      <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition line-clamp-2">
                        {guide.title}
                      </h3>

                      <div className="flex items-center justify-between pt-3 border-t border-gray-800/80">
                        <span className="text-xs text-gray-400"> </span>
                        <span className="flex items-center gap-1 text-sm font-semibold text-emerald-400 group-hover:translate-x-1 transition-transform">
                          <span>התחל</span>
                          <Play className="w-4 h-4 fill-emerald-400" />
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}

      </div>
    </div>
  );
}