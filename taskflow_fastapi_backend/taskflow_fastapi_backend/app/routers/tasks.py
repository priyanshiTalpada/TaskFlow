from datetime import datetime, timezone, date
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo import ASCENDING, DESCENDING
from app.database import collection
from app.dependencies import get_current_user
from app.schemas import TaskCreate, TaskPatch

router = APIRouter()
TRANSITIONS = {
    "todo": {"in_progress"},
    "in_progress": {"review", "todo"},
    "review": {"done", "in_progress"},
    "done": {"in_progress"},
}

def serialize_task(t):
    return {
        "id":str(t["_id"]), "project_id":t["project_id"], "title":t["title"],
        "description":t.get("description",""), "status":t["status"], "priority":t["priority"],
        "created_by":t["created_by"], "assignee_id":t.get("assignee_id"),
        "due_date":t["due_date"].isoformat() if t.get("due_date") else None,
        "completed_at":t["completed_at"].isoformat() if t.get("completed_at") else None,
        "created_at":t["created_at"].isoformat(), "updated_at":t["updated_at"].isoformat()
    }

async def find_task(task_id):
    if not ObjectId.is_valid(task_id):
        return None
    return await collection("tasks").find_one({"_id":ObjectId(task_id)})

def can_manage(task, user):
    uid = str(user["_id"])
    return user["role"] == "admin" or task["created_by"] == uid or task.get("assignee_id") == uid

@router.get("")
async def list_tasks(
    status: str | None = None, priority: str | None = None,
    project_id: str | None = None, assignee_id: str | None = None,
    q: str | None = None, sort: str = "-created_at",
    page: int = Query(1, ge=1), per_page: int = Query(20, ge=1, le=100),
    user=Depends(get_current_user)
):
    query = {}
    if status: query["status"] = status
    if priority: query["priority"] = priority
    if project_id: query["project_id"] = project_id
    if assignee_id: query["assignee_id"] = assignee_id
    if q:
        query["$or"] = [{"title":{"$regex":q,"$options":"i"}},{"description":{"$regex":q,"$options":"i"}}]
    allowed_sorts = {"created_at","-created_at","due_date","-due_date","updated_at","-updated_at"}
    if sort not in allowed_sorts:
        raise HTTPException(400, detail={"code":"INVALID_SORT","message":"Unsupported sort field","details":{"allowed":sorted(allowed_sorts)}})
    sort_field = sort.lstrip("-")
    direction = DESCENDING if sort.startswith("-") else ASCENDING
    tasks = collection("tasks")
    total = await tasks.count_documents(query)
    cursor = tasks.find(query).sort(sort_field,direction).skip((page-1)*per_page).limit(per_page)
    return {"items":[serialize_task(t) async for t in cursor], "page":page, "per_page":per_page, "total":total, "pages":(total+per_page-1)//per_page}

@router.post("", status_code=201)
async def create_task(data: TaskCreate, user=Depends(get_current_user)):
    if not ObjectId.is_valid(data.project_id):
        raise HTTPException(404, detail={"code":"PROJECT_NOT_FOUND","message":"Project not found","details":None})
    project = await collection("projects").find_one({"_id":ObjectId(data.project_id)})
    if not project:
        raise HTTPException(404, detail={"code":"PROJECT_NOT_FOUND","message":"Project not found","details":None})
    if project["owner_id"] != str(user["_id"]) and user["role"] != "admin":
        raise HTTPException(403, detail={"code":"FORBIDDEN","message":"You cannot create tasks in this project","details":None})
    if data.assignee_id and not ObjectId.is_valid(data.assignee_id):
        raise HTTPException(400, detail={"code":"INVALID_ASSIGNEE","message":"Invalid assignee_id","details":None})
    if data.assignee_id and not await collection("users").find_one({"_id":ObjectId(data.assignee_id)}):
        raise HTTPException(404, detail={"code":"ASSIGNEE_NOT_FOUND","message":"Assignee not found","details":None})
    now = datetime.now(timezone.utc)
    task = {
        "project_id":data.project_id, "title":data.title.strip(), "description":data.description,
        "priority":data.priority, "status":data.status, "created_by":str(user["_id"]),
        "assignee_id":data.assignee_id, "due_date":datetime.combine(data.due_date, datetime.min.time(), tzinfo=timezone.utc) if data.due_date else None,
        "completed_at":now if data.status == "done" else None, "created_at":now, "updated_at":now
    }
    result = await collection("tasks").insert_one(task)
    task["_id"] = result.inserted_id
    return {"task":serialize_task(task)}

@router.get("/{task_id}")
async def get_task(task_id: str, user=Depends(get_current_user)):
    task = await find_task(task_id)
    if not task:
        raise HTTPException(404, detail={"code":"TASK_NOT_FOUND","message":"Task not found","details":None})
    return {"task":serialize_task(task)}

@router.patch("/{task_id}")
async def update_task(task_id: str, data: TaskPatch, user=Depends(get_current_user)):
    task = await find_task(task_id)
    if not task:
        raise HTTPException(404, detail={"code":"TASK_NOT_FOUND","message":"Task not found","details":None})
    if not can_manage(task,user):
        raise HTTPException(403, detail={"code":"FORBIDDEN","message":"Only the creator, assignee, or an admin may update this task","details":None})
    updates = data.model_dump(exclude_unset=True)
    if "status" in updates and updates["status"] != task["status"]:
        requested = updates["status"]
        allowed = TRANSITIONS[task["status"]]
        if requested not in allowed:
            raise HTTPException(400, detail={"code":"INVALID_TRANSITION","message":f"Cannot transition task status from '{task['status']}' to '{requested}'.","details":{"current_status":task["status"],"requested_status":requested,"allowed_next":sorted(allowed)}})
        updates["completed_at"] = datetime.now(timezone.utc) if requested == "done" else None
    if "assignee_id" in updates and updates["assignee_id"] is not None:
        aid = updates["assignee_id"]
        if not ObjectId.is_valid(aid) or not await collection("users").find_one({"_id":ObjectId(aid)}):
            raise HTTPException(404, detail={"code":"ASSIGNEE_NOT_FOUND","message":"Assignee not found","details":None})
    if "due_date" in updates:
        updates["due_date"] = datetime.combine(updates["due_date"], datetime.min.time(), tzinfo=timezone.utc) if updates["due_date"] else None
    updates["updated_at"] = datetime.now(timezone.utc)
    await collection("tasks").update_one({"_id":task["_id"]},{"$set":updates})
    updated = await collection("tasks").find_one({"_id":task["_id"]})
    return {"task":serialize_task(updated)}

@router.delete("/{task_id}", status_code=204)
async def delete_task(task_id: str, user=Depends(get_current_user)):
    task = await find_task(task_id)
    if not task:
        raise HTTPException(404, detail={"code":"TASK_NOT_FOUND","message":"Task not found","details":None})
    if not can_manage(task,user):
        raise HTTPException(403, detail={"code":"FORBIDDEN","message":"Only the creator, assignee, or an admin may delete this task","details":None})
    await collection("comments").delete_many({"task_id":task_id})
    await collection("tasks").delete_one({"_id":task["_id"]})
