import { NextResponse } from "next/server";
import { validateInput } from "../../../../utils/verification.js";
import { AuthService } from "../../../../services/server/AuthService.js";

// אימות המשתמש
export async function POST(req) {
    try {
        const body = await req.json();
        const { name, email, password } = body;

        // ולידציה בסיסית של הקלט
        if (email) {
            const emailError = validateInput({ email });
            if (emailError) return NextResponse.json({ error: emailError }, { status: 400 });
        }
        if (password) {
            const passError = validateInput({ password });
            if (passError) return NextResponse.json({ error: passError }, { status: 400 });
        }
        if (!name) {
            return NextResponse.json({ error: "Name is required" }, { status: 400 });
        }

        // קריאה לשירות הרישום
        const result = await AuthService.register({ name, email, password });

        // טיפול בשגיאות לוגיות
        if (result.error) {
            return NextResponse.json({ error: result.error }, { status: 409 });
        }

        return NextResponse.json({ message: "User created successfully", user: result.user },{ status: 201 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}