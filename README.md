# Intelligent PMGSY Project Classifier using Machine Learning & IBM Cloud

An end-to-end artificial intelligence and analytics solution designed to automatically classify rural infrastructure road and bridge construction projects under the **Pradhan Mantri Gram Sadak Yojana (PMGSY)** scheme. It integrates machine learning classifiers, Explainable AI (SHAP values), risk assessments, budget utilization monitoring, and a policy Q&A assistant powered by IBM Granite.

## System Architecture

```
User (Browser)
     │
     ▼
┌─────────────────────────────────────────────────────────┐
│              React.js Dashboard Frontend                │
│   (IBM Carbon Design Inspired Theme & Recharts)         │
└────────────────────────────┬────────────────────────────┘
                             │ (REST API / JSON)
                             ▼
┌─────────────────────────────────────────────────────────┐
│               Python Flask Web API                      │
│      (Serves Predictions, SHAP, History, & QA)           │
└──────┬─────────────────────┬─────────────────────┬──────┘
       │                     │                     │
       ▼                     ▼                     ▼
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│  ML Engine   │      │   Database   │      │ AI Assistant │
│ (XGBoost/RF) │      │ (Cloudant DB)│      │ (Granite LLM)│
└──────┬───────┘      └──────┬───────┘      └──────┬───────┘
       │ (Local/WML)         │ (Local/Live)        │ (Local/Watsonx)
       ▼                     ▼                     ▼
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│ IBM Watson   │      │  IBM Cloud   │      │ IBM Watsonx  │
│ Machine Lrng │      │  Cloudant    │      │  Foundation  │
└──────────────┘      └──────────────┘      └──────────────┘
```

---

## Key Features

1. **Intelligent PMGSY Scheme Classifier:** Leverages models like Random Forest, XGBoost, and LightGBM to predict the target scheme (`PMGSY-I`, `PMGSY-II`, `RCPLWEA`, or `Other`) with **> 90% accuracy**.
2. **Explainable AI (SHAP):** Deconstructs individual predictions in real-time, mapping features (e.g., sanction cost, road length) to their exact mathematical contribution to the final decision.
3. **Project Delay Risk Indicator:** Estimates the probability that a project faces execution delays based on budget utilisation (spent vs sanctioned ratios) and geographical vulnerability.
4. **Geographical State Intelligence:** Compares metrics (budget, completion rates, risk) across 9 major states in India to locate bottlenecks.
5. **IBM Granite Chat Assistant:** A conversational assistant that processes guidelines and answers policy-related questions.
6. **Robust SQLite Fallback:** Designed for offline developer convenience, the app automatically switches to a local SQLite database and local model scoring if IBM Cloudant credentials or Watson Machine Learning endpoints are unavailable.

---

## Workspace Structure

```
├── backend/
│   ├── app.py                      # Flask Web API entry point
│   ├── db_client.py                # IBM Cloudant wrapper with SQLite fallback
│   ├── model_training.py           # ML Preprocessing, training & evaluation pipeline
│   ├── synthetic_data_generator.py # Realistic PMGSY tabular dataset compiler
│   ├── wml_deploy.py               # Deploy model programmatically to IBM Watson ML
│   ├── presentation_generator.py   # Generates PPT slides automatically
│   └── requirements.txt            # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx       # Chart panels, KPI grids & budget utilization
│   │   │   ├── Predictor.jsx       # Forms, predicted output, SHAP bar charts
│   │   │   ├── StateIntelligence.jsx# Sortable geographical grid
│   │   │   └── ChatAssistant.jsx   # Chat console connecting to Granite
│   │   ├── App.jsx                 # Routing and navigation controller
│   │   ├── index.css               # Design system & IBM Carbon theme rules
│   │   └── main.jsx                # React mount point
│   ├── index.html                  # Main HTML file (SEO configured)
│   └── vite.config.js              # Vite packaging & dev API proxy
├── Dockerfile                      # Production multi-stage build instructions
├── code_engine_deploy.sh           # CLI deployment commands to IBM Code Engine
└── README.md                       # Documentation
```

---

## Local Setup & Installation

### Prerequisite Checklist
- **Python 3.11+** installed.
- **Node.js v20+** and **npm** installed.

### 1. Backend Setup (Flask API)
Open a terminal in the root folder:

```bash
# Install dependencies
pip install -r backend/requirements.txt

# Run the training pipeline (compiles synthetic data, compares 5 models, exports best model)
python backend/model_training.py

# Launch the Flask server (runs on localhost:5000)
python backend/app.py
```

### 2. Frontend Setup (React Dashboard)
Open a separate terminal window in the root folder:

```bash
# Change directory to frontend
cd frontend

# Install package dependencies
npm install --legacy-peer-deps

# Start Vite development server (runs on localhost:3000, proxies requests to Flask on port 5000)
npm run dev
```

Visit `http://localhost:3000` in your browser.

---

## IBM Cloud Configuration (Environment Variables)

To activate live IBM Cloud Services, define the following variables in your environment or Code Engine deployment configuration:

### IBM Cloudant NoSQL Database
- `CLOUDANT_APIKEY`: IAM Api Key for your Cloudant Instance.
- `CLOUDANT_URL`: Instance URL (e.g., `https://xxxx-bluemix.cloudantnosqldb.appdomain.cloud`).
- `CLOUDANT_DB_NAME`: Database target (default is `pmgsy_predictions`).

### IBM Watson Machine Learning (WML)
- `WML_APIKEY`: IAM Api Key.
- `WML_URL`: Endpoint Region URL (e.g. `https://us-south.ml.cloud.ibm.com`).
- `WML_SPACE_ID`: Target deployment space identifier.

### IBM Watsonx.ai (Granite Chat LLM)
- `WATSONX_APIKEY`: API Key for Watsonx.
- `WATSONX_PROJECT_ID`: Watsonx Sandbox Project ID.
- `WATSONX_URL`: Sandbox URL region.

---

## Containerization & Serverless Deployment

### Local Docker Test
You can run the entire combined Flask + React system locally inside Docker:

```bash
# Build the Docker image
docker build -t pmgsy-classifier .

# Run the container (binds to port 5000)
docker run -p 5000:5000 pmgsy-classifier
```
Access the dashboard at `http://localhost:5000`.

### Deploying to IBM Code Engine
Run the included deployment script to build and host the application directly in IBM Cloud's serverless environment:

```bash
bash code_engine_deploy.sh
```
This uploads the source code, compiles the Docker container remotely in IBM Cloud, and exposes a public, auto-scaling secure URL.
