import json
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from app.core.security import decode_token
from app.websocket.manager import socket_manager

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ws", tags=["WebSockets"])

@router.websocket("/notifications")
async def websocket_notifications(
    websocket: WebSocket,
    token: str = Query(...)
):
    payload = decode_token(token)
    if not payload or not payload.get("sub"):
        await websocket.close(code=1008)
        return

    user_id = payload.get("sub")
    await socket_manager.connect_notification(user_id, websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Heartbeat or client ping
            try:
                msg = json.loads(data)
                if msg.get("type") == "PING":
                    await websocket.send_text(json.dumps({"type": "PONG"}))
            except Exception:
                pass
    except WebSocketDisconnect:
        socket_manager.disconnect_notification(user_id, websocket)

@router.websocket("/projects/{project_id}")
async def websocket_project(
    websocket: WebSocket,
    project_id: str,
    token: str = Query(...)
):
    payload = decode_token(token)
    if not payload or not payload.get("sub"):
        await websocket.close(code=1008)
        return

    user_id = payload.get("sub")
    await socket_manager.connect_project(project_id, websocket)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                # Broadcast typing or activity indicators
                if msg.get("type") in ["TYPING", "STOP_TYPING"]:
                    msg["user_id"] = user_id
                    await socket_manager.broadcast_to_project(project_id, msg)
            except Exception as e:
                logger.warning(f"Project ws error: {e}")
    except WebSocketDisconnect:
        socket_manager.disconnect_project(project_id, websocket)

@router.websocket("/conversations/{conversation_id}")
async def websocket_conversation(
    websocket: WebSocket,
    conversation_id: str,
    token: str = Query(...)
):
    payload = decode_token(token)
    if not payload or not payload.get("sub"):
        await websocket.close(code=1008)
        return

    await socket_manager.connect_conversation(conversation_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        socket_manager.disconnect_conversation(conversation_id, websocket)
