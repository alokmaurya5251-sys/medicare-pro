import AuditLog from '../models/AuditLog.js';

export const logAudit = async ({
  user,
  action,
  targetType = 'System',
  targetId = '',
  details = '',
}) => {
  try {
    await AuditLog.create({
      actor: user?._id || undefined,
      actorName: user?.name || 'System',
      actorRole: user?.role || 'system',
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      details,
    });
  } catch (err) {
    console.error('AuditLog write error:', err.message);
  }
};
