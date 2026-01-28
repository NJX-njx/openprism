from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional
import asyncio
import tempfile
import os
import subprocess

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.config import settings
from app.models.user import User
from app.models.project import Project, ProjectFile


router = APIRouter()


class CompileRequest(BaseModel):
    project_id: str
    main_file: Optional[str] = "main.tex"


class CompileResponse(BaseModel):
    success: bool
    pdf_url: Optional[str] = None
    log: Optional[str] = None
    error: Optional[str] = None


async def compile_latex(project_id: str, files: list[ProjectFile], main_file: str) -> CompileResponse:
    """Compile LaTeX files and return PDF URL or error."""
    
    with tempfile.TemporaryDirectory() as tmpdir:
        # Write all files to temp directory
        for f in files:
            if f.content:
                file_path = os.path.join(tmpdir, f.name)
                os.makedirs(os.path.dirname(file_path), exist_ok=True)
                with open(file_path, 'w', encoding='utf-8') as fp:
                    fp.write(f.content)
        
        # Run pdflatex
        main_path = os.path.join(tmpdir, main_file)
        
        if not os.path.exists(main_path):
            return CompileResponse(
                success=False,
                error=f"Main file '{main_file}' not found",
            )
        
        try:
            # Run pdflatex twice for references
            for _ in range(2):
                result = subprocess.run(
                    [
                        settings.LATEX_COMPILER,
                        '-interaction=nonstopmode',
                        '-halt-on-error',
                        '-output-directory', tmpdir,
                        main_path,
                    ],
                    capture_output=True,
                    text=True,
                    timeout=settings.LATEX_TIMEOUT,
                    cwd=tmpdir,
                )
            
            # Check for PDF
            pdf_name = main_file.replace('.tex', '.pdf')
            pdf_path = os.path.join(tmpdir, pdf_name)
            
            if os.path.exists(pdf_path):
                # TODO: Upload to S3 and return URL
                # For now, return a placeholder
                return CompileResponse(
                    success=True,
                    pdf_url=f"/api/v1/compile/pdf/{project_id}",
                    log=result.stdout[-2000:] if result.stdout else None,
                )
            else:
                return CompileResponse(
                    success=False,
                    error=result.stdout[-2000:] if result.stdout else "Compilation failed",
                    log=result.stderr,
                )
                
        except subprocess.TimeoutExpired:
            return CompileResponse(
                success=False,
                error="Compilation timed out",
            )
        except Exception as e:
            return CompileResponse(
                success=False,
                error=str(e),
            )


@router.post("/", response_model=CompileResponse)
async def compile_project(
    request: CompileRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Get project
    result = await db.execute(select(Project).where(Project.id == request.project_id))
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.owner_id != current_user.id and current_user not in project.collaborators:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Get project files
    result = await db.execute(
        select(ProjectFile).where(ProjectFile.project_id == request.project_id)
    )
    files = result.scalars().all()
    
    # Compile
    main_file = request.main_file or project.main_file
    response = await compile_latex(request.project_id, files, main_file)
    
    return response


@router.get("/pdf/{project_id}")
async def get_pdf(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # This would serve the compiled PDF from S3
    # For now, return a placeholder response
    raise HTTPException(
        status_code=501,
        detail="PDF serving not yet implemented. Configure S3 storage.",
    )
