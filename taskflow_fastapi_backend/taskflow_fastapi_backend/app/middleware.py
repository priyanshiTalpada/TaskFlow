import logging
import uuid
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger("taskflow.requests")

class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        logger.info("%s %s -> %s request_id=%s", request.method, request.url.path, response.status_code, request_id)
        return response
