from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.ai import AuditLog
from app.models.communication import Notification
from app.websocket.manager import socket_manager

async def create_audit_log(
    db: AsyncSession,
    action: str,
    resource_type: str,
    resource_id: Optional[str] = None,
    user_id: Optional[str] = None,
    ip_address: Optional[str] = None,
    metadata_json: Optional[Dict[str, Any]] = None
) -> AuditLog:
    log = AuditLog(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=str(resource_id) if resource_id else None,
        ip_address=ip_address,
        metadata_json=metadata_json or {}
    )
    db.add(log)
    return log

async def create_notification(
    db: AsyncSession,
    user_id: str,
    title: str,
    message: str,
    notification_type: str,
    link: Optional[str] = None,
    project_id: Optional[str] = None
) -> Notification:
    notif = Notification(
        user_id=user_id,
        project_id=project_id,
        title=title,
        message=message,
        type=notification_type,
        link=link
    )
    db.add(notif)
    await db.flush()
    
    # Broadcast in real-time if connected via WebSocket
    await socket_manager.send_personal_notification(
        user_id=user_id,
        payload={
            "id": notif.id,
            "title": notif.title,
            "message": notif.message,
            "type": notif.type,
            "link": notif.link,
            "created_at": notif.created_at.isoformat() if notif.created_at else None
        }
    )
    return notif
