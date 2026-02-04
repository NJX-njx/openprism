from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional
import os
import subprocess
import tempfile

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.config import settings
from app.core.storage import download_bytes, upload_bytes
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
            relative_path = f.path.lstrip("/") if f.path else f.name
            if f.content:
                file_path = os.path.join(tmpdir, relative_path)
                os.makedirs(os.path.dirname(file_path), exist_ok=True)
                with open(file_path, 'w', encoding='utf-8') as fp:
                    fp.write(f.content)
            elif f.storage_key:
                file_path = os.path.join(tmpdir, relative_path)
                os.makedirs(os.path.dirname(file_path), exist_ok=True)
                try:
                    data, _ = await download_bytes(f.storage_key)
                except Exception as exc:
                    return CompileResponse(
                        success=False,
                        error=f"Failed to fetch binary asset {f.name}: {exc}",
                    )
                with open(file_path, 'wb') as fp:
                    fp.write(data)
        
        # Run pdflatex
        main_path = os.path.join(tmpdir, main_file)
        
        if not os.path.exists(main_path):
            return CompileResponse(
                success=False,
                error=f"Main file '{main_file}' not found",
            )
        
        try:
            # Run pdflatex twice for references
            result = None
            for _ in range(2):
                result = subprocess.run(
                    [
                        settings.LATEX_COMPILER,
                        '-interaction=nonstopmode',
                        '-halt-on-error',
                        '-no-shell-escape' if settings.LATEX_NO_SHELL_ESCAPE else '-shell-escape',
                        '-output-directory', tmpdir,
                        main_path,
                    ],
                    capture_output=True,
                    text=True,
                    timeout=settings.LATEX_TIMEOUT,
                    cwd=tmpdir,
                )
                if result.returncode != 0:
                    break
            
            # Check for PDF
            main_basename = os.path.splitext(os.path.basename(main_file))[0]
            pdf_name = f"{main_basename}.pdf"
            pdf_path = os.path.join(tmpdir, pdf_name)
            
            if result and result.returncode != 0:
                return CompileResponse(
                    success=False,
                    error=result.stdout[-2000:] if result.stdout else "Compilation failed",
                    log=result.stderr,
                )

            if os.path.exists(pdf_path):
                storage_key = f"projects/{project_id}/compiled/{pdf_name}"
                with open(pdf_path, 'rb') as pdf_file:
                    pdf_bytes = pdf_file.read()
                await upload_bytes(storage_key, pdf_bytes, content_type="application/pdf")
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
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if project.owner_id != current_user.id and current_user not in project.collaborators:
        raise HTTPException(status_code=403, detail="Access denied")

    main_basename = os.path.splitext(os.path.basename(project.main_file))[0]
    pdf_name = f"{main_basename}.pdf"
    storage_key = f"projects/{project_id}/compiled/{pdf_name}"

    try:
        pdf_bytes, content_type = await download_bytes(storage_key)
    except Exception as exc:
        raise HTTPException(status_code=404, detail=f"Compiled PDF not found: {exc}") from exc

    return Response(
        content=pdf_bytes,
        media_type=content_type or "application/pdf",
    )
