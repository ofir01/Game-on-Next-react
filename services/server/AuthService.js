const db = require('../../db/models');
import { Op } from 'sequelize';
import bcrypt from "bcryptjs";
import { createSession } from "../../utils/Session";
import { sendMessage } from '../../utils/messages';
import { getResendClient } from '../../utils/messages';
import crypto from 'crypto';


export const AuthService = {
    // ==========================================
    // 1. עדכון פרופיל משתמש + התראות אבטחה
    // ==========================================
    update: async (userId, updateFields) => {
        const resend =getResendClient();
        const { name, email, currentPassword, newPassword } = updateFields;

        const user = await db.User.findByPk(userId);
        if (!user) return { error: 'NOT FOUND' };//לא קיים
        if (user.isBanned) return { error: 'USER BANNED' };//המשתמש נחסם בעבר


        const isEmailChanged = email && email !== user.email;//בדיקה אם האימייל שונה מהנוכחי
        const isPasswordChanging = newPassword && newPassword.trim() !== '';//בדיקה אם המשתמש רוצה לשנות סיסמה

        // אימות סיסמה נוכחית לשינויים רגישים
        if ((isEmailChanged || isPasswordChanging) && user.password) {
            if (!currentPassword) return { error: 'MISSING PASSWORD' };
            const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
            if (!isPasswordValid) return { error: 'INVALID PASSWORD' };
        }

        const updateData = {};
        if (name) updateData.name = name;

        // טיפול בשינוי אימייל (מצב Pending)
        if (isEmailChanged) {
            const normalizedEmail = email.trim().toLowerCase();
            //בדיקה שהאימייל החדש לא תפוס, משווים באותיות קטנות
            const emailExists = await db.User.findOne({
                where: db.sequelize.where(
                    db.sequelize.fn('LOWER', db.sequelize.col('email')),
                    normalizedEmail
                )
            });
            if (emailExists) return { error: 'EMAIL EXISTS' };

            updateData.pendingEmail = email;
            updateData.emailToken = crypto.randomBytes(32).toString('hex');
            updateData.emailTokenExpires = new Date(Date.now() + 2 * 60 * 60 * 1000);

            // א. שליחת מייל אימות לכתובת החדשה (אישור השינוי)
            // שולחים לאותו נתיב של אימות רגיל
            const verifyLink = `${process.env.NEXT_PUBLIC_BASE_URL}/verify-email?token=${updateData.emailToken}`;
            const confirmData = await sendMessage("Confirm Email", {
                user: { ...user.toJSON(), name: name || user.name, email },
                link: verifyLink
            });
            await resend.emails.send({ ...confirmData, to: email });

            // ב. שליחת התראת אבטחה לכתובת הישנה (הנוכחית)
            const securityData = await sendMessage("Security Notice", {
                user,
                message: `התקבלה בקשה לשינוי כתובת האימייל בחשבונך לכתובת החדשה: ${email}. אם לא ביצעת פעולה זו, פנה לתמיכה מיד או אפס את סיסמתך.`
            });
            await resend.emails.send({ ...securityData, to: user.email });
        }

        // טיפול בשינוי סיסמה
        if (isPasswordChanging) {
            updateData.password = await bcrypt.hash(newPassword, 10);

            const pwdNotify = await sendMessage("Security Notice", {
                user,
                message: "הסיסמה בחשבונך עודכנה בהצלחה. אם לא ביצעת פעולה זו, אנא אפס את סיסמתך מיד."
            });
            await resend.emails.send({ ...pwdNotify, to: user.email });
        }

        // ביצוע העדכון בפועל במסד הנתונים
        const [updatedRows] = await db.User.update(updateData, { where: { id: userId } });
        if (updatedRows === 0) return { error: 'NO CHANGES' };

        // יצירת Session חדש עם הנתונים המעודכנים (המשתמש נשאר מחובר עם המייל הישן בינתיים)
        const updatedUser = await db.User.findByPk(userId);
        const userData = await createSession(updatedUser);

        return {
            success: true,
            userData,
            emailChangePending: isEmailChanged
        };
    },

    // ==========================================
    // 2. פונקציית אימות אוניברסלית (Universal Verify)
    // ==========================================
    verifyToken: async (token) => {
        // א. בדיקה אם זה טוקן של החלפת אימייל (Pending Email)
        let user = await db.User.findOne({
            where: {
                emailToken: token,
                emailTokenExpires: { [Op.gt]: new Date() }
            }
        });

        if (user) {
            // מבצעים את ההחלפה בפועל ומנקים את הטוקנים של ההחלפה
            await user.update({
                email: user.pendingEmail,
                pendingEmail: null,
                emailToken: null,
                emailTokenExpires: null,
                isVerified: true 
            });
            return { success: true, type: 'EMAIL CHANGED' };
        }

        // ב. אם זה לא טוקן החלפה, בדיקה אם זה טוקן של הרשמה חדשה
        user = await db.User.findOne({
            where: {
                verificationToken: token,
                tokenExpires: { [Op.gt]: new Date() }
            }
        });

        if (user) {
            // מאשרים את המשתמש החדש ומנקים את טוקן ההרשמה
            await user.update({
                isVerified: true,
                verificationToken: null,
                tokenExpires: null
            });
            return { success: true, type: 'ACCOUNT VERIFIED' };
        }

        // ג. אם לא מצאנו את הטוקן באף אחת מהעמודות, או שפג תוקפו
        return { error: 'INVALID TOKEN' };
    },

    // ==========================================
    // 3. רישום משתמש חדש
    // ==========================================
    register: async ({ name, email, password }) => {
        const resend =getResendClient();
        const existingUser = await db.User.findOne({ where: { email } });
        if (existingUser) return { error: 'EMAIL EXISTS' };

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await db.User.create({
            name,
            email,
            password: hashedPassword,
            role: 'USER',
            isVerified: false,
            verificationToken: crypto.randomBytes(32).toString('hex'),
            tokenExpires: new Date(Date.now() + 2 * 60 * 60 * 1000)
        });


        // יצירת Session למשתמש החדש
        const userData = await createSession(newUser);

        const verificationLink = `${process.env.NEXT_PUBLIC_BASE_URL}/verify-email?token=${newUser.verificationToken}`;
        const emailData = await sendMessage("Welcome", {
            user: newUser,
            link: verificationLink
        });
        await resend.emails.send(emailData);
        return { success: true, user: userData };
    },

    // ==========================================
    // 4. התחברות משתמש קיים
    // ==========================================
    login: async (email, password) => {
        const user = await db.User.findOne({ where: { email } });
        if (!user) return { error: 'USER NOT FOUND' };
        if (user.isBanned) return { error: 'USER BANNED' };

        if (!user?.password) return { error: 'USE GOOGLE LOGIN' };
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) return { error: 'INVALID PASSWORD' };

        const userData = await createSession(user);
        return { success: true, user: userData };
    },

    // ==========================================
    // 5. בקשה לאיפוס סיסמה (שכחתי סיסמה)
    // ==========================================
    forgotPassword: async (email) => {
        const resend =getResendClient();
        const user = await db.User.findOne({ where: { email } });
        if (!user) return { error: 'USER NOT FOUND' };

        const token = crypto.randomBytes(32).toString('hex');
        const expires = new Date(Date.now() + 60 * 60 * 1000);

        await user.update({
            resetPasswordToken: token,
            resetPasswordExpires: expires
        });

        const resetLink = `${process.env.NEXT_PUBLIC_BASE_URL}/reset-password?token=${token}`;

        const emailData = await sendMessage("ResetPassword", { user, link: resetLink });
        await resend.emails.send(emailData);
        return { success: true };
    },

    // ==========================================
    // 6. איפוס סיסמה בפועל
    // ==========================================
    resetPassword: async (token, newPassword) => {
        const user = await db.User.findOne({
            where: {
                resetPasswordToken: token,
                resetPasswordExpires: { [Op.gt]: new Date() }
            }
        });

        if (!user) return { error: 'INVALID OR EXPIRED TOKEN' };

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await user.update({
            password: hashedPassword,
            resetPasswordToken: null,
            resetPasswordExpires: null
        });

        return { success: true };
    },

    // ==========================================
    // 7. שליחה חוזרת של מייל אימות (הרשמה)
    // ==========================================
    resendVerification: async (email) => {
        const resend =getResendClient();
        const user = await db.User.findOne({ where: { email, isVerified: false } });
        if (!user) return { error: 'USER NOT FOUND OR ALREADY VERIFIED', status: 404 };

        const newToken = crypto.randomBytes(32).toString('hex');
        await user.update({
            verificationToken: newToken,
            tokenExpires: new Date(Date.now() + 2 * 60 * 60 * 1000)
        });

        const link = `${process.env.NEXT_PUBLIC_BASE_URL}/verify-email?token=${newToken}`;

        const emailData = await sendMessage("Welcome", { user, link });
        await resend.emails.send(emailData);
        return { success: true };
    },

    // ==========================================
    // 8. קבלת פרופיל משתמש (לבדוק אם מחובר)
    // ==========================================
    getProfile: async (userId) => {
        const user = await db.User.findByPk(userId);
        if (!user) return null;
        if (user.isBanned) return null;
        return await createSession(user);
    },


    // ==========================================
    // 9. התחברות עם גוגל (Google OAuth)
    // ==========================================
    googleLogin: async ({ email, name, picture, googleId }) => {
        let user = await db.User.findOne({ where: { email } });

        if (!user) {
            user = await db.User.create({
                email,
                name,
                profilePicture: picture,
                googleId,
                role: 'USER',
                isVerified: true // משתמשים שמתחברים דרך גוגל נחשבים מאומתים 
            });

        } else {
            // בדיקה האם המשתמש נחסם (במידה והוא כבר קיים)
            if (user.isBanned) {
                return { error: 'USER_BANNED' };
            }

            // אם המשתמש קיים אבל עדיין אין לו את ה-googleId (נרשם בעבר רגיל), אפשר לעדכן אותו
            if (!user.googleId) {
                user.googleId = googleId;
                await user.save();
            }

            user.profilePicture = picture; // עדכון תמונת פרופיל במקרה שהמשתמש שינה אותה בגוגל
            user.isVerified = true; // משתמשים שמתחברים דרך גוגל נחשבים מאומתים
            await user.save();

        }
        // יצירת Session למשתמש המחובר
        const userData = await createSession(user);
        return { success: true, user: userData };
    }


};