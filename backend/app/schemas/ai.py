from typing import List, Optional, Any, Dict
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.user import UserResponse

class AIChatRequest(BaseModel):
    session_id: Optional[str] = None
    question: str = Field(..., min_length=2)

class AIChatSource(BaseModel):
    title: str
    snippet: str
    relevance_score: Optional[float] = None
    document_id: Optional[str] = None

class AIChatResponse(BaseModel):
    session_id: str
    reply: str
    sources: List[AIChatSource] = []
    is_grounded: bool = True
    ai_available: bool = True

class AIInsightResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    category: str
    summary: str
    recommendations: List[str] = []
    created_at: datetime

class AIAnalysisResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    health_score: float
    metrics_analyzed: Dict[str, Any]
    detected_risks: List[str] = []
    created_at: datetime

class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    ip_address: Optional[str] = None
    metadata_json: Optional[Dict[str, Any]] = None
    created_at: datetime
    user: Optional[UserResponse] = None

class GitHubActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_type: str
    author: str
    payload: Dict[str, Any]
    timestamp: datetime

class GitHubIntegrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    repo_name: str
    repo_url: str
    last_sync: datetime
    activity: List[GitHubActivityResponse] = []

class GlobalAIChatMessage(BaseModel):
    role: str # 'user' or 'assistant'
    content: str

class GlobalAIChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    history: Optional[List[GlobalAIChatMessage]] = []

class GlobalAIChatAction(BaseModel):
    label: str
    query: str

class GlobalAIChatResponse(BaseModel):
    reply: str
    suggested_actions: Optional[List[GlobalAIChatAction]] = []
    timestamp: datetime = Field(default_factory=datetime.utcnow)
