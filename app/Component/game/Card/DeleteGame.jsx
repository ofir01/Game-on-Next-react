import React from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { useGameActions } from '../../../hooks/games/useGame';

export default function DeleteGame({ game }) {
    const { deleteGame } = useGameActions();

    const handleDelete = (id, title) => {
        // שימוש ב-confirm פשוט או במודל מעוצב
        if (confirm(`האם אתה בטוח שברצונך למחוק את ${title}?`)) {
            deleteGame.mutateAsync(id)
        }
    };

    return (
        <button
            onClick={() => handleDelete(game.id, game.title)}
            disabled={deleteGame.isPending}
            className={`p-3 bg-slate-800/80 backdrop-blur-md text-red-400 rounded-xl transition-all shadow-lg border border-red-500/20 group
  ${deleteGame.isPending ? 'opacity-50 cursor-not-allowed' : 'hover:bg-red-600/20 hover:text-red-300 hover:border-red-500/50'}`}
            title="Delete"
        >
            {deleteGame.isPending ? (
                <Loader2 size={16} className="animate-spin" />
            ) : (
                <Trash2 size={16} />
            )}
        </button>
    );
}