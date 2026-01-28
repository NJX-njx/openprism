from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from typing import Dict, Set
import json

router = APIRouter()

# Store active connections per project
# In production, use Redis pub/sub for multi-instance support
active_connections: Dict[str, Set[WebSocket]] = {}


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Set[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, project_id: str):
        await websocket.accept()
        if project_id not in self.active_connections:
            self.active_connections[project_id] = set()
        self.active_connections[project_id].add(websocket)
    
    def disconnect(self, websocket: WebSocket, project_id: str):
        if project_id in self.active_connections:
            self.active_connections[project_id].discard(websocket)
            if not self.active_connections[project_id]:
                del self.active_connections[project_id]
    
    async def broadcast(self, project_id: str, message: dict, exclude: WebSocket = None):
        if project_id in self.active_connections:
            for connection in self.active_connections[project_id]:
                if connection != exclude:
                    try:
                        await connection.send_json(message)
                    except:
                        pass


manager = ConnectionManager()


@router.websocket("/{project_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    project_id: str,
):
    """
    WebSocket endpoint for real-time collaboration.
    
    Message types:
    - sync: Yjs sync message
    - awareness: Cursor/selection awareness
    - chat: In-editor chat messages
    """
    await manager.connect(websocket, project_id)
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            msg_type = message.get("type")
            
            if msg_type == "sync":
                # Forward Yjs sync messages to all other clients
                await manager.broadcast(project_id, message, exclude=websocket)
            
            elif msg_type == "awareness":
                # Forward awareness updates (cursors, selections)
                await manager.broadcast(project_id, message, exclude=websocket)
            
            elif msg_type == "chat":
                # Broadcast chat messages to all clients including sender
                await manager.broadcast(project_id, message)
            
            elif msg_type == "ping":
                await websocket.send_json({"type": "pong"})
    
    except WebSocketDisconnect:
        manager.disconnect(websocket, project_id)
        # Notify others that user left
        await manager.broadcast(project_id, {
            "type": "user_left",
            "data": {"connection_id": id(websocket)},
        })
    except Exception as e:
        manager.disconnect(websocket, project_id)
        print(f"WebSocket error: {e}")
