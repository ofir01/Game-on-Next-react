
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { WarningService } from "../../../services/client/WarningService";

export const useWarning = () => {

    const queryClient = useQueryClient();

    // Remove warning and unban user
    const removeWarningMutation = useMutation({
        mutationFn: (email) => WarningService.removeWarning(email),

    });

    return {
        removeWarningMutation,
    };
};
