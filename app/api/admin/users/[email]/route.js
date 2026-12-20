import { NextResponse } from 'next/server';
import { withTransaction } from '../../../../../utils/runAuditedTransaction'
import { UserService } from '../../../../../services/server/UserService';

//מחיקת משתמש וקטגוריות מקושרות
/*
export async function DELETE(req, { params }) {
    try {
        // שליפת האימייל מהפרמטרים של הכתובת
        const { email } = await params;
        if (!email) {
            return NextResponse.json({ error: "Email is required" }, { status: 400 });
        }

        const data = await withTransaction(async (transaction) => {
            return await UserService.delete(email, transaction);
        },
            (res) => ({
                req,
                action: 'DELETE',
                targetType: 'User',
                targetId: email,
            })
        );

        return NextResponse.json({ message: "User deleted successfully", data });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}*/


//עדכון תפקיד חדש
export async function PUT(req, { params }) {
    try {
        const { email } = await params;
        let { role } = await req.json();

        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }
        // הגדרת תפקיד ברירת מחדל אם לא סופק
        role = role || 'USER';


        // בדיקה אם התפקיד שהוזן הוא תפקיד חוקי
        if (['ADMIN'].includes(role)) {
            return NextResponse.json({ error: 'Invalid role specified' }, { status: 400 });
        }

        const data = await withTransaction(async (transaction) => {
            return await UserService.updateRole(email, role, transaction);
        },
            (res) => ({
                req,
                action: 'UPDATE',
                targetType: role,
                targetId: email,
            })
        );

        return NextResponse.json({
            message: 'Permissions updated successfully',
            user: data.user
        }, { status: 200 });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}