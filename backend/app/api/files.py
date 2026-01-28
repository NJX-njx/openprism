from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import List, Optional

from app.core.database import get_db
from app.core.security import get_current_user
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
    
    # For text files, read content
    content = None
    if file_type in ['tex', 'bib']:
        content = (await file.read()).decode('utf-8')
    
    # Create file record
    project_file = ProjectFile(
        project_id=project_id,
        name=file.filename,
        path=f"/{file.filename}",
        content=content,
        file_type=file_type,
        mime_type=file.content_type,
    )
    db.add(project_file)
    await db.flush()
    
    # TODO: For binary files, upload to S3
    
    return {"id": project_file.id, "name": project_file.name}
