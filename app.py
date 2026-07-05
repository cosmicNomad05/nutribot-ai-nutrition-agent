# =============================================================================
# app.py — Flask backend for the AI Nutrition Agent
# =============================================================================

from flask import Flask, request, jsonify, render_template
from ibm_watsonx_ai.foundation_models import Model
from ibm_watsonx_ai.foundation_models.utils.enums import ModelTypes
from ibm_watsonx_ai.metanames import GenTextParamsMetaNames as GenParams
import config
import math
import logging

# ---------------------------------------------------------------------------
# App initialisation
# ---------------------------------------------------------------------------
app = Flask(__name__)
app.secret_key = config.SECRET_KEY

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Initialise IBM watsonx.ai model
# ---------------------------------------------------------------------------
def get_watsonx_model() -> Model:
    """
    Create and return an IBM watsonx.ai Model instance.
    Credentials are read from config (sourced from .env).
    """
    credentials = {
        "url":    config.WATSONX_URL,
        "apikey": config.WATSONX_API_KEY,
    }
    params = {
        GenParams.DECODING_METHOD:    config.MODEL_PARAMS["decoding_method"],
        GenParams.MAX_NEW_TOKENS:     config.MODEL_PARAMS["max_new_tokens"],
        GenParams.MIN_NEW_TOKENS:     config.MODEL_PARAMS["min_new_tokens"],
        GenParams.STOP_SEQUENCES:     config.MODEL_PARAMS["stop_sequences"],
        GenParams.REPETITION_PENALTY: config.MODEL_PARAMS["repetition_penalty"],
    }
    return Model(
        model_id=config.WATSONX_MODEL_ID,
        credentials=credentials,
        params=params,
        project_id=config.WATSONX_PROJECT_ID,
    )

# Lazy-initialise the model once
_model: Model | None = None

def model() -> Model:
    global _model
    if _model is None:
        _model = get_watsonx_model()
    return _model

# ---------------------------------------------------------------------------
# Helper: build the prompt
# ---------------------------------------------------------------------------
def build_prompt(conversation_history: list[dict], user_message: str) -> str:
    """
    Construct a full prompt from the system instructions + conversation
    history + the new user message.
    """
    prompt_parts = [
        f"<|system|>\n{config.AGENT_INSTRUCTIONS.strip()}\n<|end|>\n"
    ]
    for turn in conversation_history[-10:]:   # keep last 10 turns as context
        role    = turn.get("role", "user")
        content = turn.get("content", "")
        if role == "user":
            prompt_parts.append(f"<|user|>\n{content}\n<|end|>\n")
        else:
            prompt_parts.append(f"<|assistant|>\n{content}\n<|end|>\n")

    prompt_parts.append(f"<|user|>\n{user_message}\n<|end|>\n<|assistant|>\n")
    return "".join(prompt_parts)

# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.route("/")
def index():
    """Serve the main chat UI."""
    return render_template("index.html")


@app.route("/api/chat", methods=["POST"])
def chat():
    """
    POST /api/chat
    Body: { "message": str, "history": [ {role, content}, ... ] }
    Returns: { "reply": str }
    """
    data    = request.get_json(silent=True) or {}
    message = data.get("message", "").strip()
    history = data.get("history", [])

    if not message:
        return jsonify({"error": "Empty message"}), 400

    if not config.WATSONX_API_KEY or not config.WATSONX_PROJECT_ID:
        return jsonify({
            "reply": (
                "⚠️ IBM watsonx.ai credentials are not configured. "
                "Please set WATSONX_API_KEY and WATSONX_PROJECT_ID in your .env file."
            )
        })

    try:
        prompt   = build_prompt(history, message)
        response = model().generate_text(prompt=prompt)
        reply    = response.strip() if isinstance(response, str) else str(response)
        return jsonify({"reply": reply})
    except Exception as exc:
        logger.error("watsonx.ai error: %s", exc)
        return jsonify({"error": f"AI service error: {str(exc)}"}), 500


@app.route("/api/bmi", methods=["POST"])
def calculate_bmi():
    """
    POST /api/bmi
    Body: { "weight_kg": float, "height_cm": float,
            "age": int, "gender": "male"|"female", "activity": str }
    Returns: { "bmi": float, "category": str, "bmr": float,
               "tdee": float, "calories_lose": float, "calories_gain": float }
    """
    data = request.get_json(silent=True) or {}
    try:
        weight   = float(data["weight_kg"])
        height   = float(data["height_cm"])
        age      = int(data.get("age", 25))
        gender   = data.get("gender", "male").lower()
        activity = data.get("activity", "sedentary")
    except (KeyError, ValueError, TypeError) as exc:
        return jsonify({"error": f"Invalid input: {exc}"}), 400

    # BMI
    height_m = height / 100
    bmi      = round(weight / (height_m ** 2), 1)

    if bmi < 18.5:
        category = "Underweight"
    elif bmi < 25:
        category = "Normal weight"
    elif bmi < 30:
        category = "Overweight"
    else:
        category = "Obese"

    # BMR — Mifflin-St Jeor equation
    if gender == "female":
        bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161
    else:
        bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5

    # TDEE activity multipliers
    activity_map = {
        "sedentary":   1.2,
        "light":       1.375,
        "moderate":    1.55,
        "active":      1.725,
        "very_active": 1.9,
    }
    multiplier = activity_map.get(activity, 1.2)
    tdee       = round(bmr * multiplier)

    return jsonify({
        "bmi":           bmi,
        "category":      category,
        "bmr":           round(bmr),
        "tdee":          tdee,
        "calories_lose": tdee - 500,   # ~0.5 kg/week deficit
        "calories_gain": tdee + 300,   # lean bulk surplus
    })


@app.route("/api/meal-plan", methods=["POST"])
def meal_plan():
    """
    POST /api/meal-plan
    Body: { "goal": str, "diet_type": str, "calories": int }
    Uses watsonx.ai to generate a 1-day Indian meal plan.
    """
    data      = request.get_json(silent=True) or {}
    goal      = data.get("goal", "balanced diet")
    diet_type = data.get("diet_type", "vegetarian")
    calories  = data.get("calories", 2000)

    if not config.WATSONX_API_KEY or not config.WATSONX_PROJECT_ID:
        return jsonify({"error": "watsonx.ai credentials not set"}), 503

    prompt = (
        f"<|system|>\n{config.AGENT_INSTRUCTIONS.strip()}\n<|end|>\n"
        f"<|user|>\nGenerate a detailed 1-day Indian {diet_type} meal plan for "
        f"a goal of '{goal}' targeting approximately {calories} calories. "
        "Include breakfast, mid-morning snack, lunch, evening snack, and dinner. "
        "For each meal include: food items, approximate calories, and key nutrients. "
        "Present it in a clean, easy-to-read format.\n<|end|>\n<|assistant|>\n"
    )

    try:
        result = model().generate_text(prompt=prompt)
        return jsonify({"plan": result.strip()})
    except Exception as exc:
        logger.error("meal plan error: %s", exc)
        return jsonify({"error": str(exc)}), 500


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    app.run(debug=config.FLASK_DEBUG, port=5000)
