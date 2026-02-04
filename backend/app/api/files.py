from fastapi import APIRouter, Depends, HTTPException, Response, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import List, Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.config import settings
from app.core.storage import download_bytes, generate_presigned_url, upload_bytes
from app.models.user import User
from app.models.project import Project, ProjectFile


router = APIRouter()


class FileResponse(BaseModel):
    id: str
    name: str
    path: str
    file_type: str
    content: Optional[str] = None

    class Config:
        from_attributes = True


class FileUpdate(BaseModel):
    content: str


class FileCreate(BaseModel):
    name: str
    path: str
    content: Optional[str] = ""
    file_type: str = "tex"


@router.get("/project/{project_id}", response_model=List[FileResponse])
async def list_project_files(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify project access
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.owner_id != current_user.id and current_user not in project.collaborators:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Get files
    result = await db.execute(
        select(ProjectFile)
        .where(ProjectFile.project_id == project_id)
        .order_by(ProjectFile.path)
    )
    files = result.scalars().all()
    
    return files


@router.get("/{file_id}", response_model=FileResponse)
async def get_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ProjectFile)
        .where(ProjectFile.id == file_id)
    )
    file = result.scalar_one_or_none()
    
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    
    # Check project access
    result = await db.execute(select(Project).where(Project.id == file.project_id))
    project = result.scalar_one_or_none()
    
    if project.owner_id != current_user.id and current_user not in project.collaborators:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return file


@router.get("/{file_id}/download")
async def download_file(
    file_id: str,
    presigned: bool = False,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(ProjectFile).where(ProjectFile.id == file_id))
    file = result.scalar_one_or_none()

    if not file:
        raise HTTPException(status_code=404, detail="File not found")

    result = await db.execute(select(Project).where(Project.id == file.project_id))
    project = result.scalar_one_or_none()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if project.owner_id != current_user.id and current_user not in project.collaborators:
        raise HTTPException(status_code=403, detail="Access denied")

    if not file.storage_key:
        if file.content is None:
            raise HTTPException(status_code=404, detail="File content not available")
        return Response(
            content=file.content.encode("utf-8"),
            media_type=file.mime_type or "text/plain",
        )

    if presigned:
        url = await generate_presigned_url(file.storage_key, settings.S3_PRESIGNED_EXPIRE_SECONDS)
        return {"url": url, "expires_in": settings.S3_PRESIGNED_EXPIRE_SECONDS}

    file_bytes, content_type = await download_bytes(file.storage_key)
    return Response(
        content=file_bytes,
        media_type=content_type or file.mime_type or "application/octet-stream",
    )


@router.post("/project/{project_id}", response_model=FileResponse, status_code=status.HTTP_201_CREATED)
async def create_file(
    project_id: str,
    request: FileCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify project access
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Create file
    file = ProjectFile(
        project_id=project_id,
        name=request.name,
        path=request.path,
        content=request.content,
        file_type=request.file_type,
    )
    db.add(file)
    await db.flush()
    
    return file


@router.put("/{file_id}", response_model=FileResponse)
async def update_file(
    file_id: str,
    request: FileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(ProjectFile).where(ProjectFile.id == file_id))
    file = result.scalar_one_or_none()
    
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    
    # Check project access
    result = await db.execute(select(Project).where(Project.id == file.project_id))
    project = result.scalar_one_or_none()
    
    if project.owner_id != current_user.id and current_user not in project.collaborators:
        raise HTTPException(status_code=403, detail="Access denied")
    
    file.content = request.content
    await db.flush()
    
    return file


@router.delete("/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(ProjectFile).where(ProjectFile.id == file_id))
    file = result.scalar_one_or_none()
    
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    
    # Check project access
    result = await db.execute(select(Project).where(Project.id == file.project_id))
    project = result.scalar_one_or_none()
    
    if project.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    await db.delete(file)


@router.post("/project/{project_id}/upload")
async def upload_file(
    project_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify project access
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Determine file type
    file_type = "other"
    if file.filename.endswith(('.tex', '.sty', '.cls')):
        file_type = "tex"
    elif file.filename.endswith('.bib'):
        file_type = "bib"
    elif file.filename.endswith(('.png', '.jpg', '.jpeg', '.gif', '.pdf')):
        file_type = "image"
    
    file_bytes = await file.read()
    file_size = str(len(file_bytes))
    max_size_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(file_bytes) > max_size_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds max size of {settings.MAX_UPLOAD_SIZE_MB}MB",
        )

    # For text files, read content
    content = None
    if file_type in ['tex', 'bib']:
        content = file_bytes.decode('utf-8', errors='replace')
    
    # Create file record
    project_file = ProjectFile(
        project_id=project_id,
        name=file.filename,
        path=f"/{file.filename}",
        content=content,
        file_type=file_type,
        mime_type=file.content_type,
        size=file_size,
    )
    db.add(project_file)
    await db.flush()
    
    if file_type not in ['tex', 'bib']:
        if file.content_type and file.content_type not in settings.ALLOWED_BINARY_MIME:
            raise HTTPException(
                status_code=415,
                detail=f"Unsupported content type: {file.content_type}",
            )
        storage_key = f"projects/{project_id}/files/{project_file.id}/{file.filename}"
        await upload_bytes(storage_key, file_bytes, content_type=file.content_type)
        project_file.storage_key = storage_key
    
    return {"id": project_file.id, "name": project_file.name}
