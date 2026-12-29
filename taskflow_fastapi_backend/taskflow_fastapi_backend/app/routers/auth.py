from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends
from pymongo.errors import DuplicateKeyError
from app.schemas import RegisterInput, LoginInput
from app.database import collection
from app.security import hash_password, verify_password, create_access_token
from app.dependencies import get_current_user, public_user

router = APIRouter()

@router.post("/register", status_code=201)
async def register(data: RegisterInput):
    users = collection("users")
    email = str(data.email).lower()
    if await users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail={"code":"EMAIL_EXISTS","message":"Email already registered","details":None})
    user = {
        "name": data.name.strip(),
        "email": email,
        "password_hash": hash_password(data.password),
        "role": "member",
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = await users.insert_one(user)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail={"code":"EMAIL_EXISTS","message":"Email already registered","details":None})
    user["_id"] = result.inserted_id
    return {"message":"User registered successfully","user":public_user(user)}

@router.post("/login")
async def login(data: LoginInput):
    user = await collection("users").find_one({"email": str(data.email).lower()})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail={"code":"INVALID_CREDENTIALS","message":"Invalid email or password","details":None})
    token = create_access_token(str(user["_id"]), user["role"])
    return {"access_token":token, "token_type":"bearer", "user":public_user(user)}

@router.get("/me")
async def me(user=Depends(get_current_user)):
    return {"user": public_user(user)}
