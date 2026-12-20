// services/contactService.js
import db from '../../db/models';

export const contactService = {
    // פונקציה לשמירת ההודעה
    saveMessage: async (formData, technicalData) => {
        try {
            return await db.ContactMessage.create({
                fullName: formData.fullName,
                email: formData.email,
                subject: formData.subject,
                message: formData.message,
                userIp: technicalData.userIp,
                userAgent: technicalData.userAgent,
                userId: technicalData.userId,
                status: 'NEW'
            });
        } catch (error) {
            throw new Error(error.message);
        }
    }
};


