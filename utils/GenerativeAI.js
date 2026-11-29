import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GOOGLE_GENERATION_CONFIG_API_KEY);
const generativeModel = 'gemini-flash-lite-latest';

// פונקציה מרכזית אחת לכל סוגי הקריאות ל-AI
export async function callLLM(prompt, customConfig = {}, isStream = false, maxRetries = 3) {
    let delay = 1000;

    for (let i = 0; i < maxRetries; i++) {
        try {
            // הגדרות ברירת מחדל נקיות (טקסט רגיל, בדיוק כמו בפונקציה הראשונה)
            const generationConfig = {
                temperature: 0.2,
                maxOutputTokens: 2000,
                ...customConfig
            };

            const model = genAI.getGenerativeModel({
                model: generativeModel, 
                generationConfig
            });

            // אם ביקשו סטרימינג
            if (isStream) {
                return await model.generateContentStream(prompt);
            }

            // קריאה רגילה
            const result = await model.generateContent(prompt);
            const textResult = result.response.text();

            if (!textResult) return null;

            // אם ביקשו במפורש JSON, נפענח אותו
            if (generationConfig.responseMimeType === 'application/json') {
                return JSON.parse(textResult);
            }

            // אחרת, נחזיר טקסט רגיל נקי (מושלם למאמן הציני)
            return textResult.trim();

        } catch (error) {
            console.warn(`Gemini API Error (attempt ${i + 1}/${maxRetries}):`, error);

            if (i === maxRetries - 1) {
                console.error('All retry attempts failed.');
                return null;
            }

            // השהייה הדרגתית לפני ניסיון חוזר (Exponential Backoff)
            await new Promise(res => setTimeout(res, delay));
            delay *= 2;
        }
    }
    return null;
}