'use client';

import React, { useState, useRef, useEffect } from 'react';
import { User, MessageSquare, Send, Globe } from 'lucide-react';
import { authService } from '../../../services/client/authService';
import { CreateButton } from '../../Component/ActionButton/ActionButton';

const MESSAGE_TYPE = 'System_Message';

export default function Userss() {
    const [userEmail, setUserEmail] = useState('');
    const [message, setMessage] = useState('');
    const [targetMode, setTargetMode] = useState('single'); // 'single' | 'all'

    const [actionStatus, setActionStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
    const timeoutRef = useRef(null);

    useEffect(() => {
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, []);

    const isEmailValid = userEmail.trim().includes('@');
    const isMessageValid = message.trim().length > 0;
    const canSendMessage = (targetMode === 'all' || isEmailValid) && isMessageValid;

    const resetActionAfterDelay = (delay = 2500) => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
            setActionStatus('idle');
        }, delay);
    };

    const handleModeChange = (mode) => {
        if (actionStatus === 'loading') return;
        setTargetMode(mode);
        if (mode === 'all') {
            setUserEmail('');
        }
    };

    const handleSendMessage = async () => {
        try {
            if (targetMode === 'single' && !isEmailValid) {
                return alert('נא להזין כתובת אימייל תקינה');
            }

            if (!isMessageValid) {
                return alert('חובה לכתוב תוכן עבור ההודעה');
            }

            if (targetMode === 'all') {
                if (!confirm('⚠️ שים לב: אתה עומד לשלוח הודעה לכל המשתמשים במערכת. האם להמשיך?')) {
                    return;
                }
            }

            setActionStatus('loading');

            const payload = {
                email: targetMode === 'single' ? userEmail.trim() : undefined,
                sendToAll: targetMode === 'all',
                type: MESSAGE_TYPE,
                customMessage: message.trim(),
            };

            await authService.sendMessage(payload);

            setMessage('');
            if (targetMode === 'single') {
                setUserEmail('');
            }
            setActionStatus('success');
            resetActionAfterDelay(3000);
        } catch (err) {
            console.error(err);
            setActionStatus('error');
            resetActionAfterDelay(2500);
        }
    };

    const sendIdleText = targetMode === 'all'
        ? 'BROADCAST TO EVERYONE'
        : 'SEND MESSAGE';

    const sendInvalidText = targetMode === 'single' && !isEmailValid
        ? 'הזן אימייל תקין'
        : 'הזן תוכן הודעה';

    return (
        <div className="max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-800 p-8 rounded-3xl shadow-2xl space-y-6">
                {/* כותרת */}
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
                    <div className="flex items-center gap-3 text-blue-400">
                        <div className="p-2.5 rounded-2xl bg-blue-500/10 border border-blue-500/20">
                            <MessageSquare size={22} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold uppercase italic tracking-wide text-white">
                                Free Message
                            </h2>
                            <p className="text-xs text-slate-400">
                                {targetMode === 'all'
                                    ? 'שליחת הודעת מערכת לכל המשתמשים'
                                    : 'שליחת הודעת מערכת למשתמש ספציפי'}
                            </p>
                        </div>
                    </div>

                    <span
                        className={`text-[11px] font-bold px-3 py-1 rounded-full border ${
                            targetMode === 'all'
                                ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                                : 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                        }`}
                    >
                        {targetMode === 'all' ? 'ALL USERS' : 'SINGLE USER'}
                    </span>
                </div>

                {/* טאבים לבחירת קהל היעד */}
                <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800">
                    <button
                        type="button"
                        onClick={() => handleModeChange('single')}
                        disabled={actionStatus === 'loading'}
                        className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all ${
                            targetMode === 'single'
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/50'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                        }`}
                    >
                        <User size={16} />
                        <span>Single User</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleModeChange('all')}
                        disabled={actionStatus === 'loading'}
                        className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all ${
                            targetMode === 'all'
                                ? 'bg-purple-600 text-white shadow-lg shadow-purple-950/50'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                        }`}
                    >
                        <Globe size={16} />
                        <span>All Users</span>
                    </button>
                </div>

                {/* שדה אימייל למשתמש בודד או באנר שידור לכל המשתמשים */}
                {targetMode === 'single' ? (
                    <div className="space-y-2 animate-in fade-in duration-200">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
                            Target User Email
                        </label>
                        <input
                            type="email"
                            dir="ltr"
                            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3.5 text-slate-100 placeholder:text-slate-600 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                            placeholder="player@nexus.com"
                            value={userEmail}
                            onChange={(e) => setUserEmail(e.target.value)}
                            disabled={actionStatus === 'loading'}
                        />
                    </div>
                ) : (
                    <div className="bg-purple-950/30 border border-purple-500/30 p-4 rounded-2xl flex items-center gap-3 animate-in fade-in duration-200">
                        <Globe className="text-purple-400 shrink-0" size={20} />
                        <span className="text-xs text-purple-200 leading-relaxed">
                            מצב שידור פעיל: ההודעה תישלח <strong>לכל המשתמשים</strong> הרשומים במערכת.
                        </span>
                    </div>
                )}

                {/* תוכן ההודעה */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between mr-1">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                            Message Content
                        </label>
                        <span className="text-[11px] text-slate-500">
                            {message.trim().length} תווים
                        </span>
                    </div>
                    <textarea
                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 h-36 text-slate-100 placeholder:text-slate-600 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none transition-all"
                        placeholder={
                            targetMode === 'all'
                                ? 'כתוב הודעה שתשלח לכל המשתמשים...'
                                : 'כתוב הודעה עבור המשתמש...'
                        }
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        disabled={actionStatus === 'loading'}
                    />
                </div>

                {/* כפתור שליחה */}
                <div className="pt-2">
                    <CreateButton
                        onClick={handleSendMessage}
                        status={actionStatus}
                        isValid={canSendMessage}
                        icon={Send}
                        idleText={sendIdleText}
                        invalidText={sendInvalidText}
                        loadingText={targetMode === 'all' ? 'משדר לכל המשתמשים...' : 'שולח הודעה...'}
                        successText="SENT SUCCESSFULLY!"
                        errorText="שליחה נכשלה"
                        idleClassName={
                            targetMode === 'all'
                                ? 'w-full bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-950/40'
                                : 'w-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-950/40'
                        }
                    />
                </div>
            </div>
        </div>
    );
}