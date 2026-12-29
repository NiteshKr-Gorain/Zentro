from fastapi import FastAPI

from app.config import settings
from app.middleware.cors import setup_middleware
from app.routes.auth import router as auth_router

app = FastAPI(title=settings.app_name)

setup_middleware(app)
app.include_router(auth_router)


@app.get("/")
def root():
    return {"message": "Server is running"}
