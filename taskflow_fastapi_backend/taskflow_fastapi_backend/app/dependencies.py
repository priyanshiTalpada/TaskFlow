from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from bson import ObjectId
import jwt
from app.database import collection
from app.security import decode_access_token

bearer = HTTPBearer(auto_error=False)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer)):
    if credentials is None:
        raise HTTPException(status_code=401, detail={"code":"AUTH_REQUIRED","message":"Authentication required","details":None})
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = payload.get("sub")
        if not ObjectId.is_valid(user_id):
            raise ValueError("Invalid user id")
    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise HTTPException(status_code=401, detail={"code":"INVALID_TOKEN","message":"Invalid or expired access token","details":None})
    user = await collection("users").find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=401, detail={"code":"USER_NOT_FOUND","message":"User no longer exists","details":None})
    return user

def public_user(user: dict) -> dict:
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
        "created_at": user["created_at"].isoformat(),
    }
