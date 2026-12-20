"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import DataHandler from '../../Component/DataHandler/DataHandler.jsx';
import { useGameSlug } from '../../hooks/useGameSlug';
import { gameSessionService } from '../../../services/client/gameSessionService';

const HEARTBEAT_INTERVAL_MS = 120000;
const GAME_STATE_POLL_INTERVAL_MS = 2000;

export default function GamePlayPage() {
    const params = useParams();
    const router = useRouter();
    const { data: game, isLoading, isError } = useGameSlug(params.Slug);
    const iframeRef = useRef(null);
    const sessionRef = useRef(null);
    const finalizingRef = useRef(false);
    const closedSessionRef = useRef(false);
    const startRequestRef = useRef(null);
    const [session, setSession] = useState(null);
    const [isFinished, setIsFinished] = useState(false);

    const readIframeGameState = useCallback(() => {
        const documentRef = iframeRef.current?.contentDocument;
        if (!documentRef) return {};

        const score = Number(documentRef.getElementById('score')?.textContent);
        const attemptsLeft = Number(documentRef.getElementById('attempts-count')?.textContent);
        const goalLeft = Number(documentRef.getElementById('goal-count')?.textContent);

        return {
            score: Number.isFinite(score) ? score : undefined,
            attemptsLeft: Number.isFinite(attemptsLeft) ? attemptsLeft : undefined,
            goalLeft: Number.isFinite(goalLeft) ? goalLeft : undefined,
        };
    }, []);

    const finishSession = useCallback(async (result) => {
        const activeSession = sessionRef.current;
        if (!activeSession || finalizingRef.current) return;

        finalizingRef.current = true;
        const { score } = readIframeGameState();

        try {
            const response = await gameSessionService.finish(activeSession.id, {
                score,
                result,
            });

            sessionRef.current = response.data;
            closedSessionRef.current = true;
            setSession(response.data);
            setIsFinished(true);
            router.replace(`/${params.Slug}`);
        } finally {
            finalizingRef.current = false;
        }
    }, [params.Slug, readIframeGameState, router]);

    useEffect(() => {
        if (!game?.id) return undefined;

        let isMounted = true;

        const startSession = async () => {
            if (!startRequestRef.current) {
                startRequestRef.current = gameSessionService.start(game.id);
            }

            const response = await startRequestRef.current;

            if (!isMounted) {
                return;
            }

            sessionRef.current = response.data;
            closedSessionRef.current = false;
            setSession(response.data);
        };

        startSession().catch(() => {});

        return () => {
            isMounted = false;
        };
    }, [game?.id, params.Slug]);

    useEffect(() => {
        if (!session?.id || isFinished) return undefined;

        const intervalId = window.setInterval(() => {
            const { score } = readIframeGameState();

            gameSessionService.heartbeat(session.id, {
                score,
            }).then((response) => {
                sessionRef.current = response.data;
                setSession(response.data);
            }).catch(() => {});
        }, HEARTBEAT_INTERVAL_MS);

        return () => window.clearInterval(intervalId);
    }, [isFinished, readIframeGameState, session?.id]);

    useEffect(() => {
        if (!session?.id || isFinished) return undefined;

        const handleVisibilityChange = () => {
            const { score } = readIframeGameState();
            const payload = {
                score,
            };

            const request = document.hidden
                ? gameSessionService.pause(session.id, payload)
                : gameSessionService.resume(session.id, payload);

            request.then((response) => {
                sessionRef.current = response.data;
                setSession(response.data);
            }).catch(() => {});
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [isFinished, readIframeGameState, session?.id]);

    useEffect(() => {
        if (!session?.id || isFinished) return undefined;

        const handleBeforeUnload = () => {
            const { score } = readIframeGameState();

            gameSessionService.abandonOnUnload(session.id, {
                score,
            });
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isFinished, readIframeGameState, session?.id]);

    useEffect(() => {
        if (!session?.id || isFinished) return undefined;

        const intervalId = window.setInterval(() => {
            const { attemptsLeft, goalLeft } = readIframeGameState();

            if (goalLeft <= 0) {
                finishSession('won');
            } else if (attemptsLeft <= 0) {
                finishSession('lost');
            }
        }, GAME_STATE_POLL_INTERVAL_MS);

        return () => window.clearInterval(intervalId);
    }, [finishSession, isFinished, readIframeGameState, session?.id]);

    return (
        <DataHandler isLoading={isLoading} isError={isError}>
            <main className="min-h-screen bg-[#080b10] text-white">
                <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
                    <Link
                        href={`/${params.Slug}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm font-bold text-gray-200 transition hover:bg-white/10"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        חזרה למשחק
                    </Link>

                    <div className="flex items-center gap-3 text-sm text-gray-300">
                        {!session && (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                                מתחיל סשן
                            </>
                        )}

                        {session && !isFinished && (
                            <span>מצב: {session.status}</span>
                        )}

                        {isFinished && (
                            <span className="inline-flex items-center gap-2 text-green-400">
                                <CheckCircle className="h-4 w-4" />
                                המשחק הסתיים
                            </span>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => finishSession('lost')}
                        disabled={!session || isFinished}
                        className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-black text-black transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-gray-600 disabled:text-gray-300"
                    >
                        סיים משחק
                    </button>
                </div>

                <iframe
                    ref={iframeRef}
                    src={game?.gameUrl}
                    title={game?.title || 'Game'}
                    onLoad={() => {
                        const contentWindow = iframeRef.current?.contentWindow;
                        if (!contentWindow) return;

                        const originalAlert = contentWindow.alert?.bind(contentWindow);
                        contentWindow.alert = (message) => {
                            const text = String(message || '');

                            if (text.includes('completed the goal')) {
                                finishSession('won');
                            } else if (text.includes('Game Over')) {
                                finishSession('lost');
                            }

                            if (originalAlert) originalAlert(message);
                        };
                    }}
                    className="h-[calc(100vh-4rem)] w-full border-0"
                />
            </main>
        </DataHandler>
    );
}
