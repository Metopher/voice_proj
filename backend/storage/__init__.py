"""Picks the storage backend from DATABASE_URL. Import `store` from here."""
from config import DATABASE_URL
from storage.base import DuplicateUserError  # noqa: F401  (re-exported for the routes)


def make_store(url):
    if url.startswith(("mongodb://", "mongodb+srv://")):
        from storage.mongo_store import MongoStore
        return MongoStore(url)
    from storage.sql_store import SqlStore
    return SqlStore(url)


store = make_store(DATABASE_URL)
