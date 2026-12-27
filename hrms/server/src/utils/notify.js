import Notification from '../models/Notification.js';

export const createNotification = async ({ recipient, title, message, type = 'info', link = '/' }) => {
  if (!recipient) return null;
  try {
    return await Notification.create({ recipient, title, message, type, link });
  } catch (err) {
    console.error('Notification create error:', err.message);
    return null;
  }
};

export const createBulkNotifications = async (recipients, payload) => {
  if (!Array.isArray(recipients) || recipients.length === 0) return [];
  const uniqueIds = [...new Set(recipients.filter(Boolean).map(String))];
  try {
    return await Notification.insertMany(
      uniqueIds.map((recipient) => ({
        recipient,
        title: payload.title,
        message: payload.message,
        type: payload.type || 'info',
        link: payload.link || '/',
      }))
    );
  } catch (err) {
    console.error('Bulk notification error:', err.message);
    return [];
  }
};
