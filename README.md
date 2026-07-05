# 🥗 NutriBot — AI Nutrition Agent

> An AI-powered nutrition assistant built with **Python Flask** and **IBM watsonx.ai Granite** models. Provides a conversational chat interface, BMI & calorie calculator, personalised Indian meal plans, and a nutrition dashboard — all in a single responsive web page.

---

## Table of Contents

1. [Features](#features)
2. [Project Structure](#project-structure)
3. [Installation](#installation)
4. [Environment Setup](#environment-setup)
5. [IBM Cloud Configuration](#ibm-cloud-configuration)
6. [Running Locally](#running-locally)
7. [Deployment](#deployment)
   - [Local Machine (Production-Grade)](#1-local-machine-production-grade-with-gunicorn)
   - [IBM Cloud Code Engine](#2-ibm-cloud-code-engine)
   - [IBM Cloud Foundry](#3-ibm-cloud-foundry)
   - [Docker (Optional)](#4-docker-optional)
8. [API Reference](#api-reference)
9. [Customising the Agent](#customising-the-agent)
10. [Screenshots](#screenshots)
11. [Troubleshooting](#troubleshooting)
12. [Future Improvements](#future-improvements)

---

## Features

| Feature | Description |
|---|---|
| 💬 **AI Chat** | Multi-turn conversation powered by IBM Granite. Markdown rendered, 10-turn memory, quick-chips for common questions |
| 🧮 **BMI Calculator** | Computes BMI, BMR, and TDEE using the Mifflin-St Jeor equation. Visual scale bar with colour-coded categories |
| 🍽️ **AI Meal Planner** | Granite generates a full 1-day Indian meal plan for your goal, diet type, and calorie target |
| 📊 **Nutrition Dashboard** | Stat cards, macro split donut chart, 10 Indian superfoods, and 8 daily health habits |
| 🌙 **Dark Mode** | One-click toggle, persisted to `localStorage` |
| 📱 **Responsive Design** | Bootstrap 5, works on mobile, tablet, and desktop |
| 🔒 **Secure Credentials** | IBM credentials loaded from `.env` — never hard-coded |

---

## Project Structure

```
NutritionAgent/
├── app.py                  # Flask application — routes, watsonx.ai client
├── config.py               # Credentials, model params, AGENT_INSTRUCTIONS
├── requirements.txt        # Python dependencies
├── .env.example            # Template for your .env file
├── templates/
│   └── index.html          # Bootstrap 5 single-page frontend
└── static/
    ├── css/
    │   └── style.css       # Custom theme + dark mode (CSS variables)
    └── js/
        └── script.js       # Chat, BMI calc, meal planner, dashboard logic
```

---

## Installation

### Prerequisites

| Requirement | Minimum version | Check |
|---|---|---|
| Python | 3.10 | `python --version` |
| pip | 23+ | `pip --version` |
| IBM Cloud account | — | [cloud.ibm.com](https://cloud.ibm.com) |
| watsonx.ai project | — | [watsonx.ai](https://dataplatform.cloud.ibm.com) |

### Step-by-step

**1. Clone or download the project**

```bash
git clone https://github.com/your-username/nutribot.git
cd nutribot/NutritionAgent
```

**2. Create a virtual environment**

```bash
# macOS / Linux
python3 -m venv venv
source venv/bin/activate

# Windows (PowerShell)
python -m venv venv
venv\Scripts\Activate.ps1
```

**3. Install dependencies**

```bash
pip install -r requirements.txt
```

---

## Environment Setup

All secrets are loaded from a `.env` file. **Never commit this file to version control.**

**1. Copy the example file**

```bash
cp .env.example .env
```

**2. Edit `.env` and fill in your values**

```dotenv
# IBM watsonx.ai credentials
WATSONX_API_KEY=your_ibm_cloud_api_key_here
WATSONX_PROJECT_ID=your_watsonx_project_id_here
WATSONX_URL=https://us-south.ml.cloud.ibm.com

# Granite model (change to another variant if needed)
WATSONX_MODEL_ID=ibm/granite-13b-chat-v2

# Flask
FLASK_DEBUG=false
SECRET_KEY=replace-with-a-long-random-string
```

> **Tip:** Generate a strong secret key with:
> ```bash
> python -c "import secrets; print(secrets.token_hex(32))"
> ```

---

## IBM Cloud Configuration

### Step 1 — Create an IBM Cloud API key

1. Log in to [cloud.ibm.com](https://cloud.ibm.com).
2. Go to **Manage → Access (IAM) → API keys**.
3. Click **Create an IBM Cloud API key**.
4. Name it (e.g. `nutribot-key`) and copy the key immediately — it is only shown once.
5. Paste it as `WATSONX_API_KEY` in your `.env`.

### Step 2 — Provision a watsonx.ai instance

1. In the IBM Cloud catalogue search for **watsonx.ai**.
2. Select a region (e.g. `us-south`) and click **Create**.
3. Open the watsonx.ai **Studio** and create a new **project**.

### Step 3 — Get your Project ID

1. Inside your watsonx.ai project, click the **Manage** tab.
2. Copy the **Project ID** (a UUID like `a1b2c3d4-...`).
3. Paste it as `WATSONX_PROJECT_ID` in your `.env`.

### Step 4 — Confirm the region URL

| Region | WATSONX_URL |
|---|---|
| US South (Dallas) | `https://us-south.ml.cloud.ibm.com` |
| EU Germany (Frankfurt) | `https://eu-de.ml.cloud.ibm.com` |
| UK South (London) | `https://eu-gb.ml.cloud.ibm.com` |
| Japan (Tokyo) | `https://jp-tok.ml.cloud.ibm.com` |

### Supported Granite Models

| Model ID | Description |
|---|---|
| `ibm/granite-13b-chat-v2` | Default — best chat quality |
| `ibm/granite-13b-instruct-v2` | Instruction-tuned variant |
| `ibm/granite-3-8b-instruct` | Smaller, faster, lower cost |
| `ibm/granite-20b-multilingual` | Multilingual (Hindi support) |

Set your preferred model in `.env` as `WATSONX_MODEL_ID`.

---

## Running Locally

```bash
# Make sure your virtual environment is active and .env is filled
python app.py
```

Open [http://localhost:5000](http://localhost:5000) in your browser.

Expected console output:

```
INFO:root: * Running on http://127.0.0.1:5000
INFO:root: * Debug mode: off
```

> Set `FLASK_DEBUG=true` in `.env` for hot-reload during development.  
> **Do not use `FLASK_DEBUG=true` in production.**

---

## Deployment

### 1. Local Machine (Production-Grade with Gunicorn)

Flask's built-in server is for development only. Use **Gunicorn** for a production local setup.

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

| Flag | Meaning |
|---|---|
| `-w 4` | 4 worker processes |
| `-b 0.0.0.0:5000` | Listen on all interfaces, port 5000 |
| `app:app` | Module `app`, Flask instance `app` |

Add `gunicorn>=21.0.0` to `requirements.txt` before deploying.

---

### 2. IBM Cloud Code Engine

IBM Cloud Code Engine runs containerised apps with zero infrastructure management.

**Prerequisites:** [IBM Cloud CLI](https://cloud.ibm.com/docs/cli) and the Code Engine plugin.

```bash
# Install CLI plugin
ibmcloud plugin install code-engine

# Log in
ibmcloud login --apikey $WATSONX_API_KEY -r us-south

# Target your resource group
ibmcloud target -g Default

# Create / select a Code Engine project
ibmcloud ce project create --name nutribot-project
ibmcloud ce project select --name nutribot-project

# Create a Secret from your .env values
ibmcloud ce secret create --name nutribot-secrets \
  --from-literal WATSONX_API_KEY=$WATSONX_API_KEY \
  --from-literal WATSONX_PROJECT_ID=$WATSONX_PROJECT_ID \
  --from-literal WATSONX_URL=$WATSONX_URL \
  --from-literal SECRET_KEY=$SECRET_KEY

# Deploy directly from source (Code Engine builds it)
ibmcloud ce application create \
  --name nutribot \
  --build-source . \
  --build-strategy buildpacks \
  --env-from-secret nutribot-secrets \
  --port 5000 \
  --min-scale 0 \
  --max-scale 3

# Get the public URL
ibmcloud ce application get --name nutribot --output url
```

> Code Engine will detect `requirements.txt` automatically via Cloud Native Buildpacks and start `app.py`.  
> For a custom start command, add a `Procfile`:
>
> ```
> web: gunicorn -w 2 -b 0.0.0.0:$PORT app:app
> ```

---

### 3. IBM Cloud Foundry

**Prerequisites:** [Cloud Foundry CLI (`cf`)](https://docs.cloudfoundry.org/cf-cli/).

**1. Create a `manifest.yml`** in the `NutritionAgent/` directory:

```yaml
---
applications:
  - name: nutribot
    memory: 256M
    instances: 1
    buildpacks:
      - python_buildpack
    command: gunicorn -w 2 -b 0.0.0.0:$PORT app:app
    env:
      WATSONX_API_KEY:    "<your-api-key>"
      WATSONX_PROJECT_ID: "<your-project-id>"
      WATSONX_URL:        "https://us-south.ml.cloud.ibm.com"
      WATSONX_MODEL_ID:   "ibm/granite-13b-chat-v2"
      SECRET_KEY:         "<your-secret-key>"
      FLASK_DEBUG:        "false"
```

> **Security:** Prefer using CF environment variables set via CLI rather than hard-coding secrets in `manifest.yml`:
> ```bash
> cf set-env nutribot WATSONX_API_KEY "your-key"
> ```

**2. Add a `runtime.txt`** to pin Python:

```
python-3.11.x
```

**3. Push the app:**

```bash
cf login -a https://api.us-south.cf.cloud.ibm.com --apikey $WATSONX_API_KEY
cf push
```

**4. Open in browser:**

```bash
cf open nutribot
```

---

### 4. Docker (Optional)

**1. Create a `Dockerfile`** in `NutritionAgent/`:

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn

# Copy source
COPY . .

EXPOSE 5000

CMD ["gunicorn", "-w", "2", "-b", "0.0.0.0:5000", "app:app"]
```

**2. Create a `.dockerignore`:**

```
venv/
__pycache__/
*.pyc
.env
.git/
```

**3. Build and run:**

```bash
# Build the image
docker build -t nutribot .

# Run with your .env file injected
docker run -p 5000:5000 --env-file .env nutribot
```

Open [http://localhost:5000](http://localhost:5000).

**4. Push to IBM Container Registry (optional):**

```bash
# Tag for IBM Container Registry
docker tag nutribot us.icr.io/<your-namespace>/nutribot:latest

# Log in and push
ibmcloud cr login
docker push us.icr.io/<your-namespace>/nutribot:latest
```

---

## API Reference

All endpoints accept and return JSON.

### `GET /`
Serves the main single-page HTML application.

---

### `POST /api/chat`

Send a user message and receive an AI-generated nutrition reply.

**Request body:**
```json
{
  "message": "What should I eat for weight loss?",
  "history": [
    { "role": "user",      "content": "Hello" },
    { "role": "assistant", "content": "Hi! How can I help?" }
  ]
}
```

**Response:**
```json
{
  "reply": "For weight loss, focus on a **calorie deficit**..."
}
```

---

### `POST /api/bmi`

Calculate BMI, BMR, and TDEE.

**Request body:**
```json
{
  "weight_kg": 70,
  "height_cm": 170,
  "age": 28,
  "gender": "male",
  "activity": "moderate"
}
```

**Activity values:** `sedentary` · `light` · `moderate` · `active` · `very_active`

**Response:**
```json
{
  "bmi": 24.2,
  "category": "Normal weight",
  "bmr": 1703,
  "tdee": 2640,
  "calories_lose": 2140,
  "calories_gain": 2940
}
```

---

### `POST /api/meal-plan`

Generate a 1-day Indian meal plan using AI.

**Request body:**
```json
{
  "goal": "weight loss",
  "diet_type": "vegetarian",
  "calories": 1800
}
```

**Goal values:** `weight loss` · `weight gain` · `muscle building` · `balanced diet` · `diabetic-friendly` · `heart-healthy` · `high protein`

**Diet type values:** `vegetarian` · `vegan` · `non-vegetarian` · `Jain` · `keto` · `high-protein`

**Response:**
```json
{
  "plan": "## 1-Day Vegetarian Weight Loss Meal Plan\n\n**Breakfast**\n..."
}
```

---

## Customising the Agent

Open [`config.py`](config.py) and edit the `AGENT_INSTRUCTIONS` string. No code changes are required anywhere else. Sections you can tune:

| Section | What to change |
|---|---|
| `Personality & Tone` | Make the agent more formal, casual, or clinical |
| `Specialisation` | Add cuisines, medical conditions, or dietary frameworks |
| `Indian Food Preferences` | Adjust regional focus (South Indian, North Indian, Bengali, etc.) |
| `Diet Specialisations` | Add or remove supported diet types |
| `BMI & Calorie Guidance` | Change how estimates are presented |
| `Safety Rules` | Tighten or loosen guardrails |
| `Response Format` | Change response length limits or output style |

You can also tune generation quality by adjusting `MODEL_PARAMS` in `config.py`:

```python
MODEL_PARAMS = {
    "decoding_method":    "greedy",    # or "sample" for more creative responses
    "max_new_tokens":     800,         # increase for longer meal plans
    "min_new_tokens":     10,
    "repetition_penalty": 1.1,         # raise to reduce repetition
    "temperature":        0.7,         # only applies with "sample" decoding
}
```

---

## Screenshots

> Add screenshots to a `docs/screenshots/` folder and update the paths below.

| Screen | Preview |
|---|---|
| **Chat Interface** | `docs/screenshots/chat.png` |
| **BMI Calculator** | `docs/screenshots/bmi.png` |
| **AI Meal Planner** | `docs/screenshots/meal-planner.png` |
| **Nutrition Dashboard** | `docs/screenshots/dashboard.png` |
| **Dark Mode** | `docs/screenshots/dark-mode.png` |

To add a screenshot:
1. Run the app locally.
2. Take a screenshot of each tab.
3. Save to `NutritionAgent/docs/screenshots/`.
4. Replace the placeholder paths above with:
   ```markdown
   ![Chat Interface](docs/screenshots/chat.png)
   ```

---

## Troubleshooting

### `ModuleNotFoundError: No module named 'ibm_watsonx_ai'`
Your virtual environment is not active or dependencies were not installed.
```bash
# Activate venv, then:
pip install -r requirements.txt
```

---

### `⚠️ IBM watsonx.ai credentials are not configured`
The `.env` file is missing or the keys are empty.
- Check `.env` exists in the same directory as `app.py`.
- Confirm `WATSONX_API_KEY` and `WATSONX_PROJECT_ID` are set and not wrapped in quotes.
- Run `python -c "from dotenv import load_dotenv; load_dotenv(); import os; print(os.getenv('WATSONX_API_KEY'))"` to verify loading.

---

### `401 Unauthorized` from watsonx.ai
- The API key is invalid or expired. Regenerate it from **IBM Cloud → Manage → IAM → API keys**.
- Ensure you are using an **IBM Cloud API key**, not a watsonx.ai service key.

---

### `404 Not Found` from watsonx.ai
- The `WATSONX_PROJECT_ID` is incorrect. Double-check the UUID in your watsonx.ai project's **Manage** tab.
- Confirm the `WATSONX_URL` region matches where your instance was provisioned.

---

### `Model not found` error
The `WATSONX_MODEL_ID` is not available in your region or account tier.
- Try `ibm/granite-3-8b-instruct` as a fallback.
- Check available models in the [IBM Foundation Model Library](https://dataplatform.cloud.ibm.com/docs/content/wsj/analyze-data/fm-models.html).

---

### `OSError: [WinError 10048]` — Port already in use
Port 5000 is occupied (common on Windows where AirPlay/Control Centre also uses 5000).
```bash
python app.py --port 5001
# or set in app.py:
app.run(port=5001)
```

---

### Chat response is truncated
Increase `max_new_tokens` in `MODEL_PARAMS` inside `config.py`:
```python
"max_new_tokens": 1200,
```

---

### Slow first response
The model is initialised lazily on the first request. Subsequent requests will be faster. This is expected behaviour.

---

## Future Improvements

| Priority | Improvement | Notes |
|---|---|---|
| 🔴 High | **Streaming responses** | Use SSE or WebSocket to stream Granite tokens word-by-word for a ChatGPT-like feel |
| 🔴 High | **Conversation persistence** | Save chat history to SQLite or Redis so sessions survive page refreshes |
| 🟡 Medium | **User profiles** | Store age, weight, dietary restrictions, and allergies to personalise every response |
| 🟡 Medium | **Food database integration** | Connect to USDA FoodData Central or Nutritionix API for real calorie lookups |
| 🟡 Medium | **Weekly meal plan** | Extend the meal planner to generate a full 7-day plan as a downloadable PDF |
| 🟡 Medium | **Voice input** | Add Web Speech API support for hands-free questions |
| 🟢 Low | **Multi-language support** | Use `ibm/granite-20b-multilingual` to answer questions in Hindi, Tamil, etc. |
| 🟢 Low | **Nutrition label scanner** | Allow photo upload of food labels, extract text with OCR, and analyse with AI |
| 🟢 Low | **Progress tracker** | Log daily meals, weight, and water intake with chart visualisations |
| 🟢 Low | **Recipe generator** | Given available ingredients, generate a healthy Indian recipe with macros |
| 🟢 Low | **Rate limiting** | Add `flask-limiter` to prevent API abuse in shared deployments |

---

## License

This project is for educational purposes as part of the **Edunet IBM AI Internship** programme.

---

## Disclaimer

NutriBot provides general nutritional information and is **not a substitute for professional medical or dietetic advice**. Always consult a registered dietitian or qualified healthcare professional before making significant dietary changes.

---

<p align="center">
  Made with ❤️ using IBM watsonx.ai Granite &nbsp;|&nbsp; Edunet IBM AI Internship
</p>
