import { NextResponse } from 'next/server';
import { CommentService } from '../../../../../services/server/commentService';
import { GameService } from '../../../../../services/server/GameService';
import { getUserId } from '../../../../../utils/verification.js';




// GET - שליפת תגובות עם פגינציה, סטטיסטיקות ופילטרים
export async function GET(req, { params }) {
    try {
        const { Slug } = await params;
        const { searchParams } = new URL(req.url);
        const game = await GameService.getGameSlug(Slug);

        if (!game) return NextResponse.json({ error: "Game not found" }, { status: 404 });

        const page = parseInt(searchParams.get('page')) || 1;
        const ratingFilter = searchParams.get('rating');
        const limit = 5;

        const { rows, count, stats } = await CommentService.getCommentsByGame(game.id, { page, limit, ratingFilter });

        return NextResponse.json({
            comments: rows,
            stats,
            pagination: { total: count, totalPages: Math.ceil(count / limit), currentPage: page }
        });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}

// POST - יצירת תגובה חדשה עם בדיקות מניעת כפילות/תגובה עצמית
export async function POST(req, { params }) {
    try {
        const { Slug } = await params;
        const body = await req.json();
        const userId = await getUserId(req);
        const game = await GameService.getGameSlug(Slug);

        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        if (!game) return NextResponse.json({ error: "Game not found" }, { status: 404 });

        const result = await CommentService.create({
            userId,
            gameId: game.id,
            content: body.content,
            parentId: body.parentId
        });

        if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });

        return NextResponse.json({ message: "Comment created successfully", comment: result.comment }, { status: 201 });
    } catch (error) {
        //console.error("Validation details:", error.errors ? error.errors.map(e => e.message) : error.message);
        return NextResponse.json({ error: error.errors ? error.errors[0].message : error.message }, { status: 500 });
    }
}

// PUT - עדכון תגובה קיימת עם בדיקות הרשאות
export async function PUT(req, { params }) {
    try {
        const { Slug } = await params;
        const body = await req.json();
        const userId = await getUserId(req);

        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const result = await CommentService.update(body.commentId, userId, body.content);

        if (result.error) return NextResponse.json({ error: result.error }, { status: 404 });

        return NextResponse.json({ message: "Comment updated successfully", comment: result.comment }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}

// DELETE - מחיקת תגובה עם בדיקות הרשאות ושליחת אזהרות במייל
export async function DELETE(req) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');
        const rawReason = searchParams.get('warningReason');
        const warningReason = (rawReason && rawReason.trim() !== "") ? rawReason : "No reason provided";
        const sendWarning = searchParams.get('sendWarning');
        const userId = await getUserId(req);

        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const result = await CommentService.delete(id, userId, warningReason, sendWarning, req);
        if (result.error) return NextResponse.json({ error: result.error }, { status: 404 });

        return NextResponse.json({
            message: "Comment deleted successfully",
            warningCount: result.warningCount,
            userBanned: result.userBanned ?? false,
            alreadyMaxWarnings: result.alreadyMaxWarnings ?? false,
        }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: error.status || 500 });
    }
}


