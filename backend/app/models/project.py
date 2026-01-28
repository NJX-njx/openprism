from sqlalchemy import Column, String, DateTime, Text, ForeignKey, Table
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from app.core.database import Base


# Association table for project collaborators
project_collaborators = Table(
    'project_collaborators',
    Base.metadata,
    Column('project_id', String(36), ForeignKey('projects.id'), primary_key=True),
    Column('user_id', String(36), ForeignKey('users.id'), primary_key=True),
    Column('role', String(50), default='editor'),  # viewer, editor, admin
    Column('created_at', DateTime, default=datetime.utcnow),
)


class Project(Base):
    __tablename__ = "projects"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    owner_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    main_file = Column(String(255), default="main.tex")
    template = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    owner = relationship("User", back_populates="owned_projects", foreign_keys=[owner_id])
    files = relationship("ProjectFile", back_populates="project", cascade="all, delete-orphan")
    collaborators = relationship("User", secondary=project_collaborators, backref="collaborated_projects")


class ProjectFile(Base):
    __tablename__ = "project_files"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False)
    name = Column(String(255), nullable=False)
    path = Column(String(500), nullable=False)  # Relative path within project
    content = Column(Text, nullable=True)  # For text files
    file_type = Column(String(50), default="tex")  # tex, bib, image, other
    mime_type = Column(String(100), nullable=True)
    size = Column(String(20), nullable=True)  # For binary files
    storage_key = Column(String(500), nullable=True)  # S3 key for binary files
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    project = relationship("Project", back_populates="files")
