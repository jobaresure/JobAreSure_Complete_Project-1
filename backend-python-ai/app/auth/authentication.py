from datetime import datetime, timedelta
from typing import Optional
import bcrypt
from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from ..database.database import get_db
from ..database.models import User, Company, UserRole
from ..config import settings

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/users/login")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="/api/users/login", auto_error=False)
company_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/companies/login")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        if hashed_password.startswith("$2") or hashed_password.startswith("$2b$") or hashed_password.startswith("$2a$"):
            return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
        return plain_password == hashed_password
    except Exception:
        return False


def hash_password(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    # Handle bcrypt 72 byte max
    if len(pwd_bytes) > 72:
        pwd_bytes = pwd_bytes[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode('utf-8')


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    payload = decode_token(token)
    user_id: int = payload.get("sub")
    role: str = payload.get("role")
    if not user_id or role not in ["seeker", "admin"]:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user or not user.is_active or user.is_blocked:
        raise HTTPException(status_code=401, detail="User not found or blocked")
    return user


def get_current_company(token: str = Depends(company_oauth2_scheme), db: Session = Depends(get_db)) -> Company:
    payload = decode_token(token)
    company_id: int = payload.get("sub")
    role: str = payload.get("role")
    if not company_id or role != "company":
        raise HTTPException(status_code=401, detail="Invalid company credentials")
    company = db.query(Company).filter(Company.id == int(company_id)).first()
    if not company or company.is_blocked:
        raise HTTPException(status_code=401, detail="Company not found or blocked")
    return company


def get_current_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


def require_seeker(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.seeker:
        raise HTTPException(status_code=403, detail="Seeker access required")
    return current_user

