"use client";

import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { PurchaseGame } from '../../../services/client/PurchaseGameService';
import { useInfiniteGames } from './useInfiniteGames';


// =========================================
// 1. Hook לביצוע רכישת משחק
// =========================================
export const usePurchaseGame = () => {
    const queryClient = useQueryClient();

    const createPaymentStripe = useMutation({
        mutationFn: async (data) => PurchaseGame.create(data),
    });

    const PaymentSuccess = async (gameId) => {
        // ברגע שהרכישה הצליחה, אנחנו אומרים ל-React Query לרענן את סטטוס הרכישה של המשחק הזה
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: ['PurchaseGame', gameId] }),
            queryClient.invalidateQueries({ queryKey: ['user-PurchaseGame'] }),
        ]);
    };
   
    return {
        createPaymentStripe, // פונקציה שמבצעת את הבקשה לשרת לעדכון סטטוס רכישה
        PaymentSuccess, // פונקציה שמעדכנת את הסטטוס של המשחק ברגע שהרכישה הצליחה
    };
}




// =========================================
// 2. Hook לשליפת סטטוס תשלום על משחק (האם המשתמש כבר קנה)
// =========================================
export const useGetPaymentStatus = (gameId, isPaid, isReleased, isAvailable, user) => {
    return useQuery({
        queryKey: ['PurchaseGame', gameId],
        queryFn: () => PurchaseGame.get(gameId),
        // ה-Hook ירוץ לשרת *רק* אם קיים מזהה משחק והמשחק זמין לרכישה ושוחרר והמשתמש מחובר(כדי למנוע קריאות מיותרות לשרת)
        enabled: !!gameId && isPaid && !!user && isReleased && isAvailable,

    });
};



// =========================================
// 3. Hook לשליפת רשימת המשחקים שהמשתמש קנה (הספרייה שלו)
// * כולל תמיכה ב-Infinite Scroll (טעינה אינסופית)
// =========================================
export const usePurchasedGames = (page = 1) => {
    return useInfiniteGames('purchasedGamesData', (pageParam) => PurchaseGame.getUserPurchasedGames(pageParam), page);
};












// =========================================
// 4. Hook לשליפת כל הרכישות למסך מנהל (כולל סינונים ועימוד)
// ה-API אמור להחזיר אובייקט עם: { purchases, totalPages, totalItems, stats }
// =========================================
export const useAdminPurchases = (filters, page) => {
    return useQuery({
        // ה-queryKey כולל את כל הפילטרים והעמוד. ברגע שאחד מהם משתנה, React Query ימשוך נתונים חדשים אוטומטית
        queryKey: ['adminPurchases', filters, page],
        queryFn: () => PurchaseGame.getAllPurchases({ ...filters, page }),

        // שומר על הנתונים הישנים בזמן מעבר עמוד כדי למנוע הבהוב של המסך 
        //keepPreviousData: true, 
        placeholderData: keepPreviousData, // התחביר החדש למניעת הבהובים במעבר עמוד!
    });
};

// =========================================
// 5. Hook לביצוע זיכוי למשתמש
// =========================================
export const useAdminRefundPurchase = () => {
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: (purchaseId) => PurchaseGame.refundPurchase(purchaseId),

        onSuccess: () => {
            // ברגע שהזיכוי מצליח, אנחנו אומרים ל-React Query לרענן את טבלת המנהל
            // זה יעדכן אוטומטית את הסטטוס ל"זוכה" וירענן את כרטיסיות הסטטיסטיקה למעלה!
            queryClient.invalidateQueries({ queryKey: ['adminPurchases'] });

            //   לרענן את הרכישות של המשתמשים כדי שאם המשתמש המזוכה מחובר, המשחק יעלם לו
            queryClient.invalidateQueries({ queryKey: ['user-PurchaseGame'] });
        },
    });

    return {
        refundPurchase: mutation.mutateAsync, // נשתמש ב-mutateAsync כדי שנוכל לחכות לתוצאה בקומפוננטה (עם await)
        isRefunding: mutation.isPending,      // מחזיר true בזמן שהזיכוי נשלח לשרת
        isSuccess: mutation.isSuccess,
        error: mutation.error
    };
};