from fastapi import APIRouter, HTTPException
from app.schemas.auth import RegisterRequest, LoginRequest, AuthResponse
from app.services.user_service import create_user, get_user_by_email, authenticate

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/register", response_model=AuthResponse)
def register(payload: RegisterRequest):
    existing = get_user_by_email(payload.email)
    if existing:
        raise HTTPException(status_code=409, detail="User already exists")

    user = create_user(payload.email, payload.name, payload.password)
    return {"ok": True, "user": user}

@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest):
    user = authenticate(payload.email, payload.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"ok": True, "user": user}

