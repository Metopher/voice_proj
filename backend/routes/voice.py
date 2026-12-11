from flask import Blueprint, request, jsonify
import config
from extensions import limiter
from storage import store
from utils.tokens import create_token, decode_token, bearer_token
from services.voice_service import embed_from_bytes, similarity

voice_bp = Blueprint("voice", __name__, url_prefix="/api/auth")


@voice_bp.route("/verify-voice", methods=["POST"])
@limiter.limit(config.RATE_LIMIT)
def verify_voice():
    user_id = decode_token(bearer_token(request), "pending")
    if not user_id:
        return jsonify({"error": "Invalid or expired login. Sign in again."}), 401

    f = request.files.get("sample")
    if not f:
        return jsonify({"error": "No voice sample uploaded."}), 400

    stored = store.get_voiceprint(user_id)
    if stored is None:
        return jsonify({"error": "No voice enrolled for this account."}), 400

    try:
        embed = embed_from_bytes(f.read())
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    score = similarity(stored, embed)
    extra = {"score": round(score, 3)} if config.DEBUG_SCORES else {}

    if score < config.VOICE_THRESHOLD:
        store.log_attempt(user_id, score, False, "below threshold", request.remote_addr)
        return jsonify({"error": "Voice did not match.", **extra}), 401

    store.log_attempt(user_id, score, True, "", request.remote_addr)
    session_token = create_token(user_id, "session", minutes=60)

    return jsonify({"message": "Login successful.", "session_token": session_token, **extra}), 200
