import psycopg
from fastapi import APIRouter, Depends, HTTPException, status

from app.db.database import get_db
from app.middleware.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.schemas.auth import AuthResponse, LoginRequest, SignUpRequest, UserResponse

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def signup(payload: SignUpRequest, db: psycopg.Connection = Depends(get_db)):
    with db.cursor() as cur:
        cur.execute(
            "SELECT id FROM comman_users WHERE LOWER(email) = %s",
            (payload.email,),
        )
        if cur.fetchone():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered",
            )

        cur.execute(
            "SELECT id FROM comman_users WHERE phone = %s",
            (payload.phone,),
        )
        if cur.fetchone():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Phone number already registered",
            )

        try:
            cur.execute(
                """
                INSERT INTO comman_users (full_name, email, phone, password)
                VALUES (%s, %s, %s, %s)
                RETURNING id, full_name, email, phone, created_at
                """,
                (
                    payload.full_name,
                    payload.email,
                    payload.phone,
                    hash_password(payload.password),
                ),
            )
            new_user = cur.fetchone()
            db.commit()
        except psycopg.errors.UniqueViolation as exc:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email or phone number already registered",
            ) from exc

    access_token = create_access_token(user_id=new_user["id"], email=new_user["email"])
    return AuthResponse(
        message="User registered successfully",
        access_token=access_token,
        user=UserResponse.model_validate(new_user),
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: psycopg.Connection = Depends(get_db)):
    identifier = payload.email_or_phone

    with db.cursor() as cur:
        cur.execute(
            """
            SELECT id, full_name, email, phone, password, created_at
            FROM comman_users
            WHERE LOWER(email) = %s OR phone = %s
            """,
            (identifier.lower(), identifier),
        )
        user = cur.fetchone()

    if not user or not verify_password(payload.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/phone or password",
        )

    access_token = create_access_token(user_id=user["id"], email=user["email"])
    return AuthResponse(
        message="Login successful",
        access_token=access_token,
        user=UserResponse.model_validate(user),
    )


@router.get("/me", response_model=UserResponse)
def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)
