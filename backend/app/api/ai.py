from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional, List
from openai import AsyncOpenAI

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.config import settings
from app.models.user import User
from app.models.project import Project, ProjectFile


router = APIRouter()

# Initialize OpenAI client
client = AsyncOpenAI(
    api_key=settings.OPENAI_API_KEY,
    base_url=settings.OPENAI_BASE_URL,
)


class ProofreadRequest(BaseModel):
    project_id: str
    content: str
    context: Optional[str] = None


class ProofreadResponse(BaseModel):
    suggestions: List[dict]
    corrected_text: Optional[str] = None


class ChatRequest(BaseModel):
    project_id: str
    message: str
    context: Optional[str] = None


class ChatResponse(BaseModel):
    response: str


class ImageToLatexRequest(BaseModel):
    project_id: str
    image_url: str  # Base64 or URL


class ImageToLatexResponse(BaseModel):
    latex: str


SYSTEM_PROMPT = """You are an AI assistant specialized in academic LaTeX writing. You help researchers with:
1. Proofreading and improving academic writing
2. Fixing LaTeX syntax errors
3. Suggesting better formatting
4. Finding and formatting citations
5. Converting images/equations to LaTeX code

Always respond in a helpful, concise manner. When providing LaTeX code, ensure it compiles correctly.
For Chinese users, respond in Chinese when the input is in Chinese."""


@router.post("/proofread", response_model=ProofreadResponse)
async def proofread(
    request: ProofreadRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify project access
    result = await db.execute(select(Project).where(Project.id == request.project_id))
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.owner_id != current_user.id and current_user not in project.collaborators:
        raise HTTPException(status_code=403, detail="Access denied")
    
    try:
        response = await client.chat.completions.create(
            model=settings.AI_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": f"""Please proofread and improve the following LaTeX content. 
Provide specific suggestions for improvements and a corrected version.

Content:
{request.content}

{"Context: " + request.context if request.context else ""}

Respond in JSON format:
{{
    "suggestions": [
        {{"type": "grammar|style|latex", "original": "...", "suggestion": "...", "explanation": "..."}}
    ],
    "corrected_text": "..."
}}"""},
            ],
            temperature=0.3,
            response_format={"type": "json_object"},
        )
        
        import json
        result = json.loads(response.choices[0].message.content)
        
        return ProofreadResponse(
            suggestions=result.get("suggestions", []),
            corrected_text=result.get("corrected_text"),
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")


@router.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify project access
    result = await db.execute(select(Project).where(Project.id == request.project_id))
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.owner_id != current_user.id and current_user not in project.collaborators:
        raise HTTPException(status_code=403, detail="Access denied")
    
    try:
        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
        ]
        
        if request.context:
            messages.append({
                "role": "user",
                "content": f"Here is the current document context:\n{request.context[:4000]}",
            })
            messages.append({
                "role": "assistant",
                "content": "I've reviewed the document context. How can I help you?",
            })
        
        messages.append({"role": "user", "content": request.message})
        
        response = await client.chat.completions.create(
            model=settings.AI_MODEL,
            messages=messages,
            temperature=0.7,
        )
        
        return ChatResponse(response=response.choices[0].message.content)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")


@router.post("/image-to-latex", response_model=ImageToLatexResponse)
async def image_to_latex(
    request: ImageToLatexRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify project access
    result = await db.execute(select(Project).where(Project.id == request.project_id))
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.owner_id != current_user.id and current_user not in project.collaborators:
        raise HTTPException(status_code=403, detail="Access denied")
    
    try:
        response = await client.chat.completions.create(
            model=settings.AI_MODEL_VISION,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": "Convert this image to LaTeX code. If it's an equation, provide the LaTeX math code. If it's a table or figure, provide appropriate LaTeX code to reproduce it. Only output the LaTeX code, nothing else.",
                        },
                        {
                            "type": "image_url",
                            "image_url": {"url": request.image_url},
                        },
                    ],
                }
            ],
            max_tokens=1000,
        )
        
        latex = response.choices[0].message.content
        # Clean up the response
        latex = latex.strip()
        if latex.startswith("```latex"):
            latex = latex[8:]
        if latex.startswith("```"):
            latex = latex[3:]
        if latex.endswith("```"):
            latex = latex[:-3]
        
        return ImageToLatexResponse(latex=latex.strip())
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")
