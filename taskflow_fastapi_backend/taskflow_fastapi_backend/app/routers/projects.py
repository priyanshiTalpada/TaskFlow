from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from app.database import collection
from app.dependencies import get_current_user
from app.schemas import ProjectInput

router = APIRouter()

def serialize_project(p):
    return {"id":str(p["_id"]), "name":p["name"], "description":p["description"],
            "owner_id":p["owner_id"], "created_at":p["created_at"].isoformat()}

@router.get("")
async def list_projects(user=Depends(get_current_user)):
    cursor = collection("projects").find({"owner_id":str(user["_id"])}).sort("created_at",-1)
    return {"items":[serialize_project(p) async for p in cursor]}

@router.post("", status_code=201)
async def create_project(data: ProjectInput, user=Depends(get_current_user)):
    project = {"name":data.name.strip(), "description":data.description,
               "owner_id":str(user["_id"]), "created_at":datetime.now(timezone.utc)}
    result = await collection("projects").insert_one(project)
    project["_id"] = result.inserted_id
    return {"project":serialize_project(project)}

@router.delete("/{project_id}", status_code=204)
async def delete_project(project_id: str, user=Depends(get_current_user)):
    if not ObjectId.is_valid(project_id):
        raise HTTPException(404, detail={"code":"PROJECT_NOT_FOUND","message":"Project not found","details":None})
    projects = collection("projects")
    project = await projects.find_one({"_id":ObjectId(project_id)})
    if not project:
        raise HTTPException(404, detail={"code":"PROJECT_NOT_FOUND","message":"Project not found","details":None})
    if project["owner_id"] != str(user["_id"]) and user["role"] != "admin":
        raise HTTPException(403, detail={"code":"FORBIDDEN","message":"Only the project owner or an admin may delete this project","details":None})
    # Assignment permits either cascade or prevent deletion. This implementation prevents deletion when tasks exist.
    if await collection("tasks").find_one({"project_id":project_id}):
        raise HTTPException(400, detail={"code":"PROJECT_HAS_TASKS","message":"Delete or move project tasks before deleting this project","details":None})
    await projects.delete_one({"_id":ObjectId(project_id)})
