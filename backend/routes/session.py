from flask import Blueprint, request, jsonify
from storage import store
from utils.tokens import decode_token, bearer_token

session_bp = Blueprint("session", __name__, url_prefix="/api/auth")


@session_bp.route("/me", methods=["GET"])
def me():
    # only a full session token works here, not pending or enroll tokens.
    # Your own backend can call this endpoint to check who a token belongs to.
    user_id = decode_token(bearer_token(request), "session")
    user = store.find_user_by_id(user_id) if user_id else None
    if not user:
        return jsonify({"error": "Not signed in."}), 401

    return jsonify({"id": user["id"], "username": user["username"], "email": user["email"]}), 200
