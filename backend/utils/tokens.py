import secrets
from datetime import datetime, timedelta, timezone
import jwt
import config
from storage import store

ALGORITHM = "HS256"

# Use JWT_SECRET if it is set. Otherwise generate a random one the first time
# and keep it in the database, so tokens stay valid after a restart.
JWT_SECRET = config.JWT_SECRET or store.get_or_create_setting("jwt_secret", lambda: secrets.token_hex(32))


def create_token(user_id: str, purpose: str, minutes: int) -> str:
    payload = {
        "sub": user_id,
        "purpose": purpose,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=minutes),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=ALGORITHM)


def decode_token(token: str, expected_purpose: str):
    """Returns the user id if the token is valid, otherwise None."""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None
    if payload.get("purpose") != expected_purpose:
        return None
    return payload["sub"]


def bearer_token(request) -> str:
    """The token from an 'Authorization: Bearer <token>' header, or ''."""
    header = request.headers.get("Authorization", "")
    return header[7:] if header.startswith("Bearer ") else ""
