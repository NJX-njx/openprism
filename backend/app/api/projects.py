from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from typing import List, Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.project import Project, ProjectFile


router = APIRouter()


class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    template: Optional[str] = None


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    main_file: Optional[str] = None


class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str]
    owner_id: str
    main_file: str
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


# Default LaTeX template
DEFAULT_TEMPLATE = r"""\documentclass[12pt]{article}
\usepackage[utf8]{inputenc}
\usepackage{amsmath,amssymb}
\usepackage{graphicx}
\usepackage{hyperref}

\title{Untitled Document}
\author{Your Name}
\date{\today}

\begin{document}

\maketitle

\begin{abstract}
Your abstract here.
\end{abstract}

\section{Introduction}
Start writing your document here.

\section{Methodology}

\section{Results}

\section{Conclusion}

\bibliographystyle{plain}
\bibliography{references}

\end{document}
"""

DEFAULT_BIB = r"""@article{example2024,
  author  = {Author, First and Author, Second},
  title   = {An Example Paper Title},
  journal = {Journal of Examples},
  year    = {2024},
  volume  = {1},
  pages   = {1--10},
}
"""


@router.get("/", response_model=List[ProjectResponse])
async def list_projects(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Get owned projects
    result = await db.execute(
        select(Project)
        .where(Project.owner_id == current_user.id)
        .order_by(Project.updated_at.desc())
    )
    projects = result.scalars().all()
    
    return projects


@router.post("/", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    request: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Create project
    project = Project(
        name=request.name,
        description=request.description,
        owner_id=current_user.id,
        template=request.template,
    )
    db.add(project)
    await db.flush()
    
    # Create default files
    main_file = ProjectFile(
        project_id=project.id,
        name="main.tex",
        path="/main.tex",
        content=DEFAULT_TEMPLATE,
        file_type="tex",
    )
    
    bib_file = ProjectFile(
        project_id=project.id,
        name="references.bib",
        path="/references.bib",
        content=DEFAULT_BIB,
        file_type="bib",
    )
    
    db.add(main_file)
    db.add(bib_file)
    await db.flush()
    
    return project


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project)
        .where(Project.id == project_id)
        .options(selectinload(Project.files))
    )
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check access
    if project.owner_id != current_user.id and current_user not in project.collaborators:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return project


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: str,
    request: ProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    if request.name:
        project.name = request.name
    if request.description is not None:
        project.description = request.description
    if request.main_file:
        project.main_file = request.main_file
    
    await db.flush()
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    await db.delete(project)
