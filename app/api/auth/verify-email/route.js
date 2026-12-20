import { NextResponse } from 'next/server';
import { AuthService } from "../../../../services/server/AuthService.js";


export async function POST(req) {
    try {
        const { token } = await req.json();

        if (!token) {
            return NextResponse.json({ error: 'TOKEN REQUIRED' }, { status: 400 });
        }
        const result = await AuthService.verifyToken(token);

        if (result.error) {
            return NextResponse.json({ error: result.error }, { status: 400 });
        }
        return NextResponse.json({ success: true, message: 'Email verified successfully' }, { status: 200 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}