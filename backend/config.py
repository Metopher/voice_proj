"""All settings in one place. Every value can be changed with an environment variable."""
import os
from dotenv import load_dotenv

load_dotenv()

# Which database to use. The scheme picks the storage code:
#   mongodb://...  mongodb+srv://...   -> storage/mongo_store.py
#   postgresql://...  mysql://...  sqlite:///...  -> storage/sql_store.py
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///voiceauth.db")

# Leave empty to have one generated on first start and saved in the database.
JWT_SECRET = os.getenv("JWT_SECRET", "")

# Minimum similarity score (0 to 1) for a voice to count as a match.
VOICE_THRESHOLD = float(os.getenv("VOICE_THRESHOLD", "0.78"))

# Websites allowed to call the API from a browser, comma separated.
ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:8080").split(",") if o.strip()]

# Attempts allowed per IP address on login, sign-up and voice checks.
RATE_LIMIT = os.getenv("RATE_LIMIT", "10 per minute")

# Set to true when running behind a proxy (like the nginx in docker-compose),
# so rate limits use the real visitor's IP instead of the proxy's.
TRUST_PROXY = os.getenv("TRUST_PROXY", "false").lower() == "true"

# Return the voice match score in responses. Only for tuning, never in production.
DEBUG_SCORES = os.getenv("DEBUG_SCORES", "false").lower() == "true"
