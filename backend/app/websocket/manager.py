import json
import logging
from typing import Dict, List, Set, Any
from fastapi import WebSocket

logger = logging.getLogger(__name__)

class ConnectionManager:
    def __init__(self):
        # Room -> List of WebSockets
        self.project_rooms: Dict[str, Set[WebSocket]] = {}
        self.conversation_rooms: Dict[str, Set[WebSocket]] = {}
        # User ID -> List of WebSockets for live notifications
        self.user_notification_sockets: Dict[str, Set[WebSocket]] = {}

    async def connect_notification(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        if user_id not in self.user_notification_sockets:
            self.user_notification_sockets[user_id] = set()
        self.user_notification_sockets[user_id].add(websocket)

    def disconnect_notification(self, user_id: str, websocket: WebSocket):
        if user_id in self.user_notification_sockets:
            self.user_notification_sockets[user_id].discard(websocket)
            if not self.user_notification_sockets[user_id]:
                del self.user_notification_sockets[user_id]

    async def connect_project(self, project_id: str, websocket: WebSocket):
        await websocket.accept()
        if project_id not in self.project_rooms:
            self.project_rooms[project_id] = set()
        self.project_rooms[project_id].add(websocket)

    def disconnect_project(self, project_id: str, websocket: WebSocket):
        if project_id in self.project_rooms:
            self.project_rooms[project_id].discard(websocket)
            if not self.project_rooms[project_id]:
                del self.project_rooms[project_id]

    async def connect_conversation(self, conversation_id: str, websocket: WebSocket):
        await websocket.accept()
        if conversation_id not in self.conversation_rooms:
            self.conversation_rooms[conversation_id] = set()
        self.conversation_rooms[conversation_id].add(websocket)

    def disconnect_conversation(self, conversation_id: str, websocket: WebSocket):
        if conversation_id in self.conversation_rooms:
            self.conversation_rooms[conversation_id].discard(websocket)
            if not self.conversation_rooms[conversation_id]:
                del self.conversation_rooms[conversation_id]

    async def broadcast_to_project(self, project_id: str, message: Dict[str, Any]):
        if project_id in self.project_rooms:
            payload = json.dumps(message)
            dead_sockets = set()
            for ws in self.project_rooms[project_id]:
                try:
                    await ws.send_text(payload)
                except Exception as e:
                    logger.warning(f"Error sending to project ws: {e}")
                    dead_sockets.add(ws)
            for dead in dead_sockets:
                self.project_rooms[project_id].discard(dead)

    async def broadcast_to_conversation(self, conversation_id: str, message: Dict[str, Any]):
        if conversation_id in self.conversation_rooms:
            payload = json.dumps(message)
            dead_sockets = set()
            for ws in self.conversation_rooms[conversation_id]:
                try:
                    await ws.send_text(payload)
                except Exception as e:
                    logger.warning(f"Error sending to conv ws: {e}")
                    dead_sockets.add(ws)
            for dead in dead_sockets:
                self.conversation_rooms[conversation_id].discard(dead)

    async def send_personal_notification(self, user_id: str, payload: Dict[str, Any]):
        if user_id in self.user_notification_sockets:
            msg = json.dumps({"type": "NOTIFICATION", "data": payload})
            dead_sockets = set()
            for ws in self.user_notification_sockets[user_id]:
                try:
                    await ws.send_text(msg)
                except Exception as e:
                    logger.warning(f"Error sending notification ws: {e}")
                    dead_sockets.add(ws)
            for dead in dead_sockets:
                self.user_notification_sockets[user_id].discard(dead)

socket_manager = ConnectionManager()
