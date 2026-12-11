from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
import config
from extensions import limiter
from storage import store, DuplicateUserError
from utils.tokens import create_token, decode_token, bearer_token
from services.voice_service import embed_from_bytes, average_embeddings

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

MIN_SAMPLES = 3


@auth_bp.route("/register", methods=["POST"])
@limiter.limit(config.RATE_LIMIT)
def register():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not username or not email or len(password) < 6:
        return jsonify({
            "error": "Username, email and a password of at least 6 characters are required."
        }), 400

    try:
        user_id = store.create_user(username, email, generate_password_hash(password))
    except DuplicateUserError:
        return jsonify({"error": "Username or email already exists."}), 409

    enroll_token = create_token(user_id, "enroll", minutes=15)

    return jsonify({
        "message": "User created. Voice enrollment required.",
        "user_id": user_id,
        "enroll_token": enroll_token,
    }), 201


@auth_bp.route("/enroll-voice", methods=["POST"])
@limiter.limit(config.RATE_LIMIT)
def enroll_voice():
    user_id = decode_token(bearer_token(request), "enroll")
    if not user_id:
        return jsonify({"error": "Invalid or expired enrollment token."}), 401

    files = request.files.getlist("samples")
    if len(files) < MIN_SAMPLES:
        return jsonify({
            "error": f"At least {MIN_SAMPLES} voice samples are required."
        }), 400

    embeds = []
    for i, f in enumerate(files, start=1):
        try:
            embeds.append(embed_from_bytes(f.read()))
        except ValueError as e:
            return jsonify({"error": f"Sample {i}: {e}"}), 400

    voiceprint = average_embeddings(embeds)
    store.save_voiceprint(user_id, voiceprint.tolist(), len(embeds))

    return jsonify({"message": "Voice enrolled successfully."}), 200


@auth_bp.route("/login", methods=["POST"])
@limiter.limit(config.RATE_LIMIT)
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    user = store.find_user_by_email(email)

    # same message for "no such user" and "wrong password",
    # so attackers can't discover which emails are registered
    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    pending_token = create_token(user["id"], "pending", minutes=5)

    return jsonify({
        "message": "Password correct. Voice verification required.",
        "pending_token": pending_token,
        "voice_enrolled": user["voice_enrolled"],
    }), 200
