from datetime import date
from typing import Literal
from pydantic import BaseModel, EmailStr, Field, ConfigDict

Priority = Literal["low", "medium", "high"]
TaskStatus = Literal["todo", "in_progress", "review", "done"]

class RegisterInput(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class LoginInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)

class ProjectInput(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    description: str = Field(default="", max_length=2000)

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    project_id: str
    description: str = ""
    priority: Priority = "medium"
    status: TaskStatus = "todo"
    assignee_id: str | None = None
    due_date: date | None = None

class TaskPatch(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    priority: Priority | None = None
    status: TaskStatus | None = None
    assignee_id: str | None = None
    due_date: date | None = None

class CommentInput(BaseModel):
    body: str = Field(min_length=1, max_length=5000)
