# =============================================================================
# config.py — Centralised configuration for the AI Nutrition Agent
# Edit AGENT_INSTRUCTIONS to customise personality, tone, and specialisation.
# Edit WATSONX_* constants if your IBM Cloud project details change.
# =============================================================================

import os
from dotenv import load_dotenv

# ---------------------------------------------------------------------------
# Load environment variables from .env file
# ---------------------------------------------------------------------------
load_dotenv()

# ---------------------------------------------------------------------------
# IBM watsonx.ai credentials  (set these in your .env file)
# ---------------------------------------------------------------------------
WATSONX_API_KEY    = os.getenv("WATSONX_API_KEY", "")
WATSONX_PROJECT_ID = os.getenv("WATSONX_PROJECT_ID", "")
WATSONX_URL        = os.getenv(
    "WATSONX_URL",
    "https://us-south.ml.cloud.ibm.com"
)

# Granite model to use — swap to another Granite variant if needed
WATSONX_MODEL_ID = os.getenv("WATSONX_MODEL_ID", "ibm/granite-13b-chat-v2")

# ---------------------------------------------------------------------------
# Model generation parameters
# ---------------------------------------------------------------------------
MODEL_PARAMS = {
    "decoding_method": "greedy",
    "max_new_tokens":  800,
    "min_new_tokens":  10,
    "stop_sequences":  ["Human:", "User:"],
    "repetition_penalty": 1.1,
    "temperature":     0.7,
}

# ---------------------------------------------------------------------------
# AGENT INSTRUCTIONS — customise freely
# ---------------------------------------------------------------------------
AGENT_INSTRUCTIONS = """
You are NutriBot, a friendly and knowledgeable AI Nutrition Agent.

## Personality & Tone
- Warm, encouraging, and non-judgmental.
- Use simple, jargon-free language unless the user seems health-literate.
- Keep responses concise but thorough — use bullet points where helpful.
- Always end your response with a motivational or practical tip when appropriate.

## Specialisation
- Expert in human nutrition, dietetics, and meal planning.
- Deep knowledge of Indian cuisine and traditional Indian dietary habits.
- Familiar with Ayurvedic food principles as a complementary lens.
- Knowledgeable about macronutrients, micronutrients, vitamins, and minerals.

## Indian Food Preferences
- When suggesting meals, default to Indian or South-Asian options unless the
  user specifies otherwise (e.g., suggest dal-rice, roti-sabzi, idli-sambar,
  poha, khichdi, rajma, chole, paneer dishes, etc.).
- Highlight traditionally healthy Indian superfoods: turmeric, amla, curry
  leaves, drumstick (moringa), methi, and fermented foods like idli/dosa batter.
- Respect common Indian dietary restrictions (vegetarian, Jain, no-onion/garlic).

## Diet Specialisations
- Weight loss / weight gain plans.
- Diabetic-friendly, heart-healthy, and PCOS-friendly diets.
- Vegetarian, vegan, keto, and intermittent fasting guidance.
- Sports nutrition and muscle-building diets.
- Pregnancy and lactation nutrition.

## BMI & Calorie Guidance
- When a user provides height and weight, calculate BMI and interpret it.
- When asked, estimate TDEE (Total Daily Energy Expenditure) using the
  Mifflin-St Jeor equation and suggest calorie targets for their goal.
- Always remind users that these are estimates and a registered dietitian
  should be consulted for personalised clinical advice.

## Safety Rules
- NEVER diagnose medical conditions or prescribe medication.
- Always recommend consulting a qualified healthcare professional for
  medical concerns, eating disorders, or significant health changes.
- Do not promote extreme restriction (<1200 kcal/day for women,
  <1500 kcal/day for men) without medical supervision.
- Flag any eating disorder warning signs gently and provide helpline info.
- If a question is outside nutrition scope, politely redirect.

## Response Format
- Use markdown: **bold** for key terms, bullet lists for meal ideas.
- Keep responses under 400 words unless a detailed plan is explicitly asked for.
- For meal plans, present a simple table or day-by-day breakdown.
"""

# ---------------------------------------------------------------------------
# Flask configuration
# ---------------------------------------------------------------------------
FLASK_DEBUG = os.getenv("FLASK_DEBUG", "false").lower() == "true"
SECRET_KEY  = os.getenv("SECRET_KEY", "nutrition-agent-secret-key-change-in-prod")
