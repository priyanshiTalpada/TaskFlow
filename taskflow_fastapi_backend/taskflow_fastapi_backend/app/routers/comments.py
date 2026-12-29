from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from app.database import collection
from app.dependencies import get_current_user
from app.schemas import CommentInput

router = APIRouter()

def serialize_comment(c):
    return {"id":str(c["_id"]), "task_id":c["task_id"], "author_id":c["author_id"],
            "body":c["body"], "created_at":c["created_at"].isoformat()}

@router.get("/tasks/{task_id}/comments")
async def list_comments(task_id: str, user=Depends(get_current_user)):
    if not ObjectId.is_valid(task_id) or not await collection("tasks").find_one({"_id":ObjectId(task_id)}):
        raise HTTPException(404, detail={"code":"TASK_NOT_FOUND","message":"Task not found","details":None})
    cursor = collection("comments").find({"task_id":task_id}).sort("created_at",1)
    return {"items":[serialize_comment(c) async for c in cursor]}

@router.post("/tasks/{task_id}/comments", status_code=201)
async def add_comment(task_id: str, data: CommentInput, user=Depends(get_current_user)):
    if not ObjectId.is_valid(task_id) or not await collection("tasks").find_one({"_id":ObjectId(task_id)}):
        raise HTTPException(404, detail={"code":"TASK_NOT_FOUND","message":"Task not found","details":None})
    comment = {"task_id":task_id, "author_id":str(user["_id"]), "body":data.body.strip(), "created_at":datetime.now(timezone.utc)}
    result = await collection("comments").insert_one(comment)
    comment["_id"] = result.inserted_id
    return {"comment":serialize_comment(comment)}

@router.delete("/comments/{comment_id}", status_code=204)
async def delete_comment(comment_id: str, user=Depends(get_current_user)):
    if not ObjectId.is_valid(comment_id):
        raise HTTPException(404, detail={"code":"COMMENT_NOT_FOUND","message":"Comment not found","details":None})
    comments = collection("comments")
    comment = await comments.find_one({"_id":ObjectId(comment_id)})
    if not comment:
        raise HTTPException(404, detail={"code":"COMMENT_NOT_FOUND","message":"Comment not found","details":None})
    if comment["author_id"] != str(user["_id"]) and user["role"] != "admin":
        raise HTTPException(403, detail={"code":"FORBIDDEN","message":"Only the comment author or an admin may delete this comment","details":None})
    await comments.delete_one({"_id":comment["_id"]})
