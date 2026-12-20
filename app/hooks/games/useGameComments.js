"use client";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { commentsService } from '../../../services/client/commentsService';

export const useGameComments = (Slug, page = 1, rating = null) => {
    const queryClient = useQueryClient();

    // 1. שליפת התגובות (Query)
    const query = useQuery({
        queryKey: ['comments', Slug, page, rating],
        queryFn: () => commentsService.get(Slug, page, rating),
        placeholderData: keepPreviousData,
        enabled: !!Slug,
    });

    // 2. מוטציה להוספת תגובה/תגובת משנה
    const addReplyMutation = useMutation({
        mutationFn: (data) =>
            commentsService.create(Slug, data),
        onSuccess: () => {
            // מרענן את כל התגובות של המשחק הזה
            queryClient.invalidateQueries(['comments', Slug]);
        },
    });

    // 3. מוטציה למחיקת תגובה
    const deleteMutation = useMutation({
        mutationFn: ({ commentId, warningReason = null, sendWarning = false }) =>
            commentsService.delete(Slug, { commentId, warningReason, sendWarning }),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['comments', Slug],
                exact: false // כדי להבטיח ריענון של כל העמודים
            });
        },
    });

    // 4. מוטציה לעריכת תגובה
    const editMutation = useMutation({
        mutationFn: (data) => commentsService.edit(Slug, data),
        onSuccess: () => {
            queryClient.invalidateQueries(['comments', Slug]);
        },
    });

    // מחזירים אובייקט אחד שמכיל הכל
    return {
        // הנתונים והסטטוס של השליפה
        data: query.data,
        isLoading: query.isLoading,
        isError: query.isError,
        isPlaceholderData: query.isPlaceholderData,

        // פונקציות הפעולה (חשופות לקומפוננטה)
        createComment: addReplyMutation.mutate,
        isAddingReply: addReplyMutation.isPending,
        deleteComment: deleteMutation.mutate,
        editComment: editMutation.mutate,
        isEditing: editMutation.isPending,
        isDeleting: deleteMutation.isPending
    };
};












