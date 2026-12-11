from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

# Counts requests per IP address, in memory. Fine for one server process.
limiter = Limiter(key_func=get_remote_address, storage_uri="memory://")
