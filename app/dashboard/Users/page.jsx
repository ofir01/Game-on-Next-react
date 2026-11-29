'use client';

import { toast } from 'sonner';
import React, { useState } from 'react';
import { Users, User, MessageSquare, AlertTriangle, Send, Globe } from 'lucide-react';
import { authService } from '../../../services/client/authService';
import ActionButton from '../../Component/ActionButton/ActionButton';

const MESSAGE_TYPE = 'System_Message';

export default function Userss() {
    const [userEmail, setUserEmail] = useState('');
    const [message, setMessage] = useState('');
    const [targetMode, setTargetMode] = useState('single'); // 'single' | 'all'

    // מעקב אחרי הפעולה הפעילה והסטטוס שלה
    const [activeAction, setActiveAction] = useState(null); // 'send_message' | 'delete' | null
    const [actionStatus, setActionStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'

    // תנאי תקינות לשליחת הודעה חופשית
    const isEmailValid = userEmail.trim().includes('@');
    const isMessageValid = message.trim().length > 0;
    const canSendMessage = (targetMode === 'all' || isEmailValid) && isMessageValid;

    // תנאי תקינות למחיקת משתמש
    const canDeleteUser = targetMode !== 'all' && isEmailValid;

    const resetActionAfterDelay = (delay = 2500) => {
        setTimeout(() => {
            setActionStatus('idle');
            setActiveAction(null);
        }, delay);
    };

    const handleUserAction = async (actionType) => {
        try {
            if (actionType === 'send_message') {
                if (targetMode === 'single' && !isEmailValid) {
                    return toast.error('נא להזין כתובת אימייל תקינה');
                }

                if (!isMessageValid) {
                    return toast.error('חובה לכתוב תוכן עבור ההודעה');
                }

                if (targetMode === 'all') {
                    if (!confirm('⚠️ שים לב: אתה עומד לשלוח הודעה לכל המשתמשים במערכת. האם להמשיך?')) {
                        return;
                    }
                }

                setActiveAction('send_message');
                setActionStatus('loading');

                const payload = {
                    email: targetMode === 'single' ? userEmail.trim() : undefined,
                    sendToAll: targetMode === 'all',
                    type: MESSAGE_TYPE,
                    customMessage: message.trim(),
                };

                await authService.sendMessage(payload);

                const successMsg = targetMode === 'all'
                    ? 'ההודעה נשלחה בהצלחה לכל המשתמשים!'
                    : `ההודעה נשלחה בהצלחה ל-${userEmail.trim()}`;

                toast.success(successMsg);
                setMessage('');
                setActionStatus('success');
                resetActionAfterDelay(3000);

            } else if (actionType === 'delete') {
                if (targetMode === 'all' || !isEmailValid) {
                    return toast.error('נא להזין כתובת אימייל תקינה למחיקה');
                }

                if (!confirm('מחיקת משתמש היא פעולה בלתי הפיכה. להמשיך?')) {
                    return;
                }

                setActiveAction('delete');
                setActionStatus('loading');

                await authService.deleteUser(userEmail.trim());

                toast.success('המשתמש הוסר בהצלחה');
                setUserEmail('');
                setActionStatus('success');
                resetActionAfterDelay(3000);
            }
        } catch (err) {
            console.error(err);
            const errMsg = err.response?.data?.error || err.response?.data?.message || err.message;
            toast.error('שגיאה: ' + errMsg);
            setActionStatus('error');
            resetActionAfterDelay(2500);
        }
    };

    const sendButtonStatus = activeAction === 'send_message' ? actionStatus : 'idle';
    const deleteButtonStatus = activeAction === 'delete' ? actionStatus : 'idle';

    const sendIdleText = targetMode === 'all'
        ? 'BROADCAST TO EVERYONE'
        : 'SEND MESSAGE';

    const sendInvalidText = targetMode === 'single' && !isEmailValid
        ? 'הזן אימייל תקין'
        : 'הזן תוכן הודעה';

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-right-4 duration-500">
            {/* צד שמאל: ניהול משתמש ספציפי */}
            <div className="bg-slate-900/40 border border-slate-800 p-8 rounded-3xl space-y-6 h-fit">
                <div className="flex items-center gap-3 text-red-400">
                    <Users size={24} />
                    <h2 className="text-xl font-bold uppercase italic">User Management</h2>
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Target User Email</label>
                    <input
                        type="email"
                        className={`w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 focus:ring-2 focus:ring-red-500 outline-none transition-all ${targetMode === 'all' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        placeholder="player@nexus.com"
                        value={userEmail}
                        onChange={(e) => setUserEmail(e.target.value)}
                        disabled={targetMode === 'all' || actionStatus === 'loading'}
                    />
                    {targetMode === 'all' && (
                        <p className="text-xs text-blue-400 mt-1">* Email input disabled while "All Users" is selected</p>
                    )}
                </div>

                <div className="pt-4 border-t border-slate-800 mt-4">
                    <ActionButton
                        onClick={() => handleUserAction('delete')}
                        status={deleteButtonStatus}
                        isValid={canDeleteUser}
                        icon={AlertTriangle}
                        idleText="BAN & REMOVE USER"
                        invalidText={targetMode === 'all' ? 'DISABLED IN ALL USERS MODE' : 'הזן אימייל תקין למחיקה'}
                        loadingText="מסיר משתמש..."
                        successText="USER REMOVED!"
                        errorText="מחיקה נכשלה"
                        idleClassName="bg-red-950/60 hover:bg-red-900/70 border border-red-500/50 text-red-300"
                        successClassName="bg-emerald-600 text-white"
                    />
                </div>
            </div>

            {/* צד ימין: שליחת הודעה חופשית */}
            <div className="bg-slate-900/40 border border-slate-800 p-8 rounded-3xl space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-blue-400">
                        <MessageSquare size={24} />
                        <h2 className="text-xl font-bold uppercase italic">Free Message</h2>
                    </div>
                </div>

                {/* טאבים לבחירת קהל היעד */}
                <div className="flex p-1 bg-slate-950 rounded-xl border border-slate-800">
                    <button
                        type="button"
                        onClick={() => setTargetMode('single')}
                        disabled={actionStatus === 'loading'}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all ${targetMode === 'single' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <User size={16} /> Single User
                    </button>
                    <button
                        type="button"
                        onClick={() => setTargetMode('all')}
                        disabled={actionStatus === 'loading'}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all ${targetMode === 'all' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <Globe size={16} /> All Users
                    </button>
                </div>

                {targetMode === 'all' && (
                    <div className="bg-blue-900/20 border border-blue-500/30 p-3 rounded-xl flex items-center gap-3 animate-in fade-in duration-300">
                        <Globe className="text-blue-400 shrink-0" size={20} />
                        <span className="text-xs text-blue-200">
                            Broadcast Mode: sending free message to <strong>ALL</strong> users.
                        </span>
                    </div>
                )}

                <div className="space-y-2 animate-in fade-in zoom-in duration-300">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Message Content</label>
                    <textarea
                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 h-36 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                        placeholder={targetMode === 'all' ? 'Write a free message for all users...' : 'Write a free message for this user...'}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        disabled={actionStatus === 'loading'}
                    />
                </div>

                <ActionButton
                    onClick={() => handleUserAction('send_message')}
                    status={sendButtonStatus}
                    isValid={canSendMessage}
                    icon={Send}
                    idleText={sendIdleText}
                    invalidText={sendInvalidText}
                    loadingText={targetMode === 'all' ? 'משדר לכל המשתמשים...' : 'שולח הודעה...'}
                    successText="SENT SUCCESSFULLY!"
                    errorText="שליחה נכשלה"
                    idleClassName={
                        targetMode === 'all'
                            ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-900/20'
                            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20'
                    }
                />
            </div>
        </div>
    );
}