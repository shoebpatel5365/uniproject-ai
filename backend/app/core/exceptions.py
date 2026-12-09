from fastapi import HTTPException, status
from fastapi.responses import JSONResponse
from fastapi.requests import Request

class AppException(HTTPException):
    def __init__(self, error_code: str, message: str, status_code: int = status.HTTP_400_BAD_REQUEST):
        super().__init__(status_code=status_code, detail=message)
        self.error_code = error_code
        self.message = message
        self.status_code = status_code

class NotFoundException(AppException):
    def __init__(self, message: str = "Resource not found"):
        super().__init__(error_code="NOT_FOUND", message=message, status_code=status.HTTP_404_NOT_FOUND)

class ForbiddenException(AppException):
    def __init__(self, message: str = "You do not have permission to perform this action"):
        super().__init__(error_code="FORBIDDEN", message=message, status_code=status.HTTP_403_FORBIDDEN)

class UnauthorizedException(AppException):
    def __init__(self, message: str = "Could not validate credentials"):
        super().__init__(error_code="UNAUTHORIZED", message=message, status_code=status.HTTP_401_UNAUTHORIZED)

class ConflictException(AppException):
    def __init__(self, message: str = "Resource already exists"):
        super().__init__(error_code="CONFLICT", message=message, status_code=status.HTTP_409_CONFLICT)

class ValidationException(AppException):
    def __init__(self, message: str = "Validation failed"):
        super().__init__(error_code="VALIDATION_ERROR", message=message, status_code=status.HTTP_422_UNPROCESSABLE_ENTITY)

async def app_exception_handler(request: Request, exc: AppException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.error_code,
            "message": exc.message
        }
    )
