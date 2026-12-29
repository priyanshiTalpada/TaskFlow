from fastapi import FastAPI
from app.config import settings
from app.database import connect_to_mongo, close_mongo_connection
from app.errors import register_error_handlers
from app.middleware import RequestContextMiddleware
from app.routers import auth, projects, tasks, comments

def create_app(testing: bool = False) -> FastAPI:
    application = FastAPI(title=settings.APP_NAME)
    application.add_middleware(RequestContextMiddleware)
    register_error_handlers(application)

    @application.on_event("startup")
    async def startup():
        if not testing:
            await connect_to_mongo()

    @application.on_event("shutdown")
    async def shutdown():
        if not testing:
            await close_mongo_connection()

    @application.get("/")
    async def home():
        return {"message": "Welcome to TaskFlow API", "status": "success"}

    @application.get("/health")
    async def health():
        from fastapi import HTTPException
        from app.database import get_client
        try:
            await get_client().admin.command("ping")
            return {"status": "healthy", "database": "connected"}
        except Exception:
            raise HTTPException(status_code=503, detail={
                "code": "DATABASE_UNAVAILABLE",
                "message": "Database connection failed",
                "details": None,
            })

    application.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
    application.include_router(projects.router, prefix="/api/v1/projects", tags=["Projects"])
    application.include_router(tasks.router, prefix="/api/v1/tasks", tags=["Tasks"])
    application.include_router(comments.router, prefix="/api/v1", tags=["Comments"])
    return application
