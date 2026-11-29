'use client';

import { useState } from 'react';
import { BookOpen, Maximize2, Minimize2, ChevronRight, Menu } from 'lucide-react';

export default function GuidesClient({ initialGuides }) {
  const [guides] = useState(initialGuides);
  const [selectedGuide, setSelectedGuide] = useState(initialGuides[0] || null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const categories = guides.reduce((acc, guide) => {
    acc[guide.category] = acc[guide.category] || [];
    acc[guide.category].push(guide);
    return acc;
  }, {});

  if (!selectedGuide) {
    return (
      <div className="p-8 text-center text-gray-400 bg-gray-900 h-screen flex flex-col items-center justify-center">
        <BookOpen className="w-12 h-12 mb-4 text-emerald-500 animate-pulse" />
        <p className="text-lg">לא נמצאו קבצי הדרכה בתיקיית <code className="text-emerald-400">public/guides</code>.</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 font-sans dir-rtl" dir="rtl">
      
      {/* סרגל צדדי */}
      <aside className={`${isSidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-gray-800 border-l border-gray-700 flex flex-col overflow-hidden relative`}>
        <div className="p-4 border-b border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg text-emerald-400">
            <BookOpen className="w-6 h-6" />
            <span>ספריית הדרכות</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {Object.entries(categories).map(([catName, catGuides]) => (
            <div key={catName} className="space-y-2">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2">
                {catName}
              </h3>
              <div className="space-y-1">
                {catGuides.map((guide) => {
                  const isSelected = selectedGuide.id === guide.id;
                  return (
                    <button
                      key={guide.id}
                      onClick={() => setSelectedGuide(guide)}
                      className={`w-full text-right px-3 py-2.5 rounded-lg text-sm transition flex items-center justify-between ${
                        isSelected
                          ? 'bg-emerald-600 text-white font-medium shadow-md'
                          : 'text-gray-300 hover:bg-gray-700/60 hover:text-white'
                      }`}
                    >
                      <span className="truncate">{guide.title}</span>
                      {isSelected && <ChevronRight className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* אזור התצוגה הראשי */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-gray-950">
        <header className="h-14 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-4 z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700 transition"
              title="תפריט"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base font-semibold text-gray-200">
              {selectedGuide.category} / <span className="text-emerald-400">{selectedGuide.title}</span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-700 text-gray-200 hover:bg-gray-600 transition"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-4 h-4" />
                  <span>צא ממסך מלא</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4" />
                  <span>מצגת (מסך מלא)</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* שימוש ב-src רגיל מתוך public */}
        <div className={`flex-1 relative w-full h-full bg-white ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}>
          <iframe
            key={selectedGuide.id}
            src={selectedGuide.url}
            title={selectedGuide.title}
            className="w-full h-full border-none"
          />
        </div>
      </main>
    </div>
  );
}