from pymongo import AsyncMongoClient
from app.config import settings

_client = None
_database = None

async def connect_to_mongo():
    global _client, _database
    _client = AsyncMongoClient(settings.MONGO_URL)
    _database = _client[settings.DATABASE_NAME]
    await _client.admin.command("ping")
    await _database.users.create_index("email", unique=True)
    await _database.tasks.create_index("status")
    await _database.tasks.create_index("project_id")
    await _database.tasks.create_index("assignee_id")
    return _database

async def close_mongo_connection():
    global _client
    if _client is not None:
        await _client.close()
        _client = None

def get_client():
    global _client
    if _client is None:
        _client = AsyncMongoClient(settings.MONGO_URL)
    return _client

def get_database():
    global _database
    if _database is None:
        _database = get_client()[settings.DATABASE_NAME]
    return _database

def collection(name: str):
    return get_database()[name]
