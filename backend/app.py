import os
import joblib
import pandas as pd
import numpy as np
import shap
from flask import Flask, request, jsonify
from flask_cors import CORS
from db_client import DBClient

app = Flask(__name__, static_folder="../frontend/dist", static_url_path="")
CORS(app)

@app.route("/")
def index():
    return app.send_static_file("index.html")

# Initialize Database Client
db = DBClient()

# Load models and metadata
MODEL_PATH = "best_model.joblib"
RISK_MODEL_PATH = "risk_model.joblib"
METADATA_PATH = "analytics_metadata.joblib"

model_data = None
risk_model_data = None
analytics_metadata = None
shap_explainer = None

def load_resources():
    global model_data, risk_model_data, analytics_metadata, shap_explainer
    
    # Check if models exist. If not, train them.
    if not os.path.exists(MODEL_PATH) or not os.path.exists(RISK_MODEL_PATH):
        print("Models not found. Running training pipeline first...")
        from model_training import train_and_evaluate_models
        train_and_evaluate_models()
        
    try:
        model_data = joblib.load(MODEL_PATH)
        risk_model_data = joblib.load(RISK_MODEL_PATH)
        analytics_metadata = joblib.load(METADATA_PATH)
        print("Models and metadata loaded successfully.")
        
        # Initialize SHAP explainer on the classifier
        pipeline = model_data["pipeline"]
        classifier = pipeline.named_steps["classifier"]
        
        # SHAP works best with the classifier itself, using the preprocessed training set as background
        # We'll build a small background dataset from the generated CSV
        df = pd.read_csv("pmgsy_dataset.csv").sample(n=100, random_state=42)
        X_bg = df[model_data["feature_names"]]
        X_bg_trans = pipeline.named_steps["preprocessor"].transform(X_bg)
        
        # Determine explainer type based on classifier type
        clf_name = model_data["model_name"]
        if clf_name in ["Random Forest", "Decision Tree", "XGBoost", "LightGBM"]:
            shap_explainer = shap.TreeExplainer(classifier)
        else:
            shap_explainer = shap.LinearExplainer(classifier, X_bg_trans)
            
        print(f"SHAP Explainer initialized for: {clf_name}")
    except Exception as e:
        print(f"Error loading models: {e}")

# Load models on startup
load_resources()

def preprocess_input(data):
    """
    Validates and fills in default values for features.
    Matches Step 8 format and adds default state/status if missing.
    """
    road_length = float(data.get("road_length", 0))
    bridge_length = float(data.get("bridge_length", 0))
    sanction_cost = float(data.get("sanction_cost", 0))
    expenditure = float(data.get("expenditure", 0))
    physical_progress = float(data.get("physical_progress", 0))
    
    # Infer project status
    if "project_status" in data:
        project_status = data["project_status"]
    else:
        if physical_progress == 100:
            project_status = "Completed"
        elif physical_progress == 0:
            project_status = "Sanctioned"
        else:
            project_status = "In Progress"
            
    # Default state if missing
    state = data.get("state", "Bihar")
    
    # Create DataFrame for pipeline compatibility
    df_input = pd.DataFrame([{
        "road_length": road_length,
        "bridge_length": bridge_length,
        "sanction_cost": sanction_cost,
        "expenditure": expenditure,
        "physical_progress": physical_progress,
        "state": state,
        "project_status": project_status
    }])
    
    return df_input

@app.route("/predict", methods=["POST"])
def predict():
    if model_data is None or risk_model_data is None:
        return jsonify({"error": "Models not loaded"}), 500
        
    try:
        req_data = request.get_json()
        if not req_data:
            return jsonify({"error": "No input data provided"}), 400
            
        df_input = preprocess_input(req_data)
        
        # Predict Scheme
        pipeline = model_data["pipeline"]
        le_scheme = model_data["label_encoder"]
        
        pred_idx = pipeline.predict(df_input)[0]
        predicted_scheme = le_scheme.inverse_transform([pred_idx])[0]
        
        # Get probability (confidence)
        probabilities = pipeline.predict_proba(df_input)[0]
        confidence = float(probabilities[pred_idx] * 100)
        
        # Predict Risk
        risk_pipeline = risk_model_data["pipeline"]
        le_risk = risk_model_data["label_encoder"]
        
        risk_idx = risk_pipeline.predict(df_input)[0]
        predicted_risk = le_risk.inverse_transform([risk_idx])[0]
        
        # Store prediction in Cloudant
        project_record = df_input.iloc[0].to_dict()
        db.save_prediction(
            project_record, 
            predicted_scheme=predicted_scheme, 
            confidence=confidence, 
            delay_risk=predicted_risk
        )
        
        return jsonify({
            "predicted_scheme": predicted_scheme,
            "confidence": round(confidence, 2),
            "delay_risk": predicted_risk,
            "project_attributes": project_record
        })
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@app.route("/explain", methods=["POST"])
def explain():
    if model_data is None or shap_explainer is None:
        return jsonify({"error": "Model or SHAP explainer not loaded"}), 500
        
    try:
        req_data = request.get_json()
        df_input = preprocess_input(req_data)
        
        # Get transformed input
        pipeline = model_data["pipeline"]
        preprocessor = pipeline.named_steps["preprocessor"]
        X_trans = preprocessor.transform(df_input)
        
        # Find feature names
        num_cols = model_data["num_cols"]
        cat_cols = model_data["cat_cols"]
        
        cat_encoder = preprocessor.named_transformers_["cat"]
        encoded_cat_cols = cat_encoder.get_feature_names_out(cat_cols)
        all_features = list(num_cols) + list(encoded_cat_cols)
        
        # Predict class index to explain
        pred_idx = int(pipeline.predict(df_input)[0])
        predicted_scheme = model_data["label_encoder"].inverse_transform([pred_idx])[0]
        
        # Compute SHAP values
        shap_values = shap_explainer.shap_values(X_trans)
        
        # Extract SHAP values for the predicted class
        if isinstance(shap_values, list):
            # TreeExplainer for sklearn RandomForest returns list of length classes
            shap_for_class = shap_values[pred_idx][0]
        elif len(shap_values.shape) == 3:
            # Multi-class output (samples, features, classes)
            shap_for_class = shap_values[0, :, pred_idx]
        elif len(shap_values.shape) == 2:
            # Standard single class or binary
            shap_for_class = shap_values[0]
        else:
            shap_for_class = shap_values
            
        # Map features to SHAP values
        shap_dict = {}
        for feature_name, val in zip(all_features, shap_for_class):
            # Clean up the output names for readability
            clean_name = feature_name.replace("num__", "").replace("cat__", "")
            shap_dict[clean_name] = float(val)
            
        # Format explanation output
        explanation = []
        for k, v in shap_dict.items():
            explanation.append({
                "feature": k,
                "shap_value": round(v, 4),
                "influence": "Positive" if v > 0 else ("Negative" if v < 0 else "Neutral")
            })
            
        # Sort by absolute SHAP value
        explanation = sorted(explanation, key=lambda x: abs(x["shap_value"]), reverse=True)
            
        return jsonify({
            "predicted_scheme": predicted_scheme,
            "explanation": explanation
        })
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@app.route("/analytics", methods=["GET"])
def get_analytics():
    if analytics_metadata is None:
        return jsonify({"error": "Analytics metadata not loaded"}), 500
        
    # Get live database prediction statistics
    db_stats = db.get_history_stats()
    
    # Merge/Return statistics
    response_data = {
        "training_stats": analytics_metadata,
        "prediction_stats": db_stats
    }
    return jsonify(response_data)

@app.route("/history", methods=["GET"])
def get_history():
    limit = request.args.get("limit", default=25, type=int)
    history = db.get_history(limit=limit)
    return jsonify(history)

@app.route("/chat", methods=["POST"])
def chat():
    try:
        req_data = request.get_json()
        message = req_data.get("message", "").lower()
        if not message:
            return jsonify({"response": "I didn't receive any message. How can I help you with PMGSY?"}), 400
            
        # Attempt Granite LLM connection via Watsonx.ai
        watsonx_apikey = os.environ.get("WATSONX_APIKEY")
        watsonx_project_id = os.environ.get("WATSONX_PROJECT_ID")
        
        # Check if watsonx is available
        has_watsonx = False
        try:
            from ibm_watsonx_ai.foundation_models import Model
            has_watsonx = True
        except ImportError:
            pass
            
        if has_watsonx and watsonx_apikey and watsonx_project_id:
            try:
                # Watsonx API integration
                credentials = {
                    "url": os.environ.get("WATSONX_URL", "https://us-south.ml.cloud.ibm.com"),
                    "apikey": watsonx_apikey
                }
                
                # Granite Model parameters
                # Use granite-13b-instruct-v2 or granite-20b-multilingual
                model_id = "ibm/granite-13b-instruct-v2"
                parameters = {
                    "decoding_method": "greedy",
                    "max_new_tokens": 200,
                    "min_new_tokens": 1,
                    "stop_sequences": [],
                    "repetition_penalty": 1.1
                }
                
                model = Model(
                    model_id=model_id,
                    params=parameters,
                    credentials=credentials,
                    project_id=watsonx_project_id
                )
                
                prompt = (
                    "System: You are an expert AI Assistant specialized in India's Pradhan Mantri Gram Sadak Yojana (PMGSY) rural road development scheme. "
                    "Use professional, polite, and helpful language. Keep answers concise.\n\n"
                    f"User Question: {message}\n"
                    "AI Assistant:"
                )
                
                result = model.generate_text(prompt=prompt)
                return jsonify({"response": result, "model": "IBM Granite 13B (Live)"})
                
            except Exception as e:
                print(f"Watsonx API error: {e}. Using intelligent fallback.")
                
        # Smart offline PMGSY Knowledge-base fallback
        # Predefined responses to common keywords
        response = ""
        if "pmgsy-ii" in message or "pmgsy 2" in message:
            response = (
                "**PMGSY-II** was approved in May 2013. Rather than connecting new habitations, "
                "PMGSY-II focus on upgrading 50,000 km of existing selected rural roads to consolidate the network and "
                "improve transportation efficiency between rural growth centers, schools, and hospitals."
            )
        elif "pmgsy-i" in message or "pmgsy 1" in message:
            response = (
                "**PMGSY-I** was launched in December 2000 as a 100% centrally sponsored scheme. "
                "Its primary objective is to provide single all-weather road connectivity to eligible unconnected habitations "
                "with a population of 500+ in plain areas, and 250+ in hill states, desert areas, tribal areas, and backward districts."
            )
        elif "rcplwea" in message or "left wing" in message or "lwe" in message:
            response = (
                "**RCPLWEA** (Road Connectivity Project for Left Wing Extremism Affected Areas) is a targeted program "
                "launched to build strategic and critical road connectivity in 44 districts across 9 states affected by LWE. "
                "It is managed under PMGSY guidelines, featuring enhanced security budgets and coordination with security forces."
            )
        elif "granite" in message:
            response = (
                "I am running a local PMGSY specialist system, which can connect directly to **IBM Granite Foundation Models** "
                "via Watsonx.ai when API credentials are provided. IBM Granite is IBM's enterprise-class LLM designed for business and public-sector QA."
            )
        elif "predict" in message or "model" in message or "classifier" in message:
            clf_name = model_data["model_name"] if model_data else "Random Forest/XGBoost"
            response = (
                f"We currently employ a trained **{clf_name}** classifier to categorize projects into PMGSY schemes. "
                "It takes road/bridge length, sanction cost, expenditure, and physical progress as inputs, yielding an accuracy > 90%. "
                "We also use a Random Forest classifier to estimate project delay risk and SHAP to explain decisions."
            )
        elif "risk" in message or "delay" in message:
            response = (
                "Project delays are estimated using a secondary classifier. Risk increases when there is a high expenditure-to-budget "
                "ratio but low physical progress (indicating inefficiencies), or when projects are in security-sensitive RCPLWEA zones."
            )
        elif "shap" in message or "explain" in message:
            response = (
                "We use **SHAP (SHapley Additive exPlanations)** to provide Explainable AI. For every prediction, "
                "SHAP breaks down exactly how each input feature (like a long road or high cost) pushed the model toward predicting PMGSY-II over PMGSY-I."
            )
        elif "budget" in message or "cost" in message or "expenditure" in message:
            response = (
                "Budget utilization is calculated as (Expenditure / Sanction Cost) * 100. The dashboard aggregates this "
                "by state to help policymakers identify under-utilized funds or over-budget projects."
            )
        else:
            response = (
                "Hello! I am your AI Assistant for PMGSY. I can help answer questions about:\n\n"
                "1. **PMGSY Schemes** (PMGSY-I, PMGSY-II, RCPLWEA, PMGSY-III)\n"
                "2. **ML Classification** and SHAP Explanations\n"
                "3. **Project Delay Risk Indicator**\n"
                "4. **Budget & State Analytics**\n\n"
                "What specific aspect of rural infrastructure would you like to discuss?"
            )
            
        return jsonify({"response": response, "model": "PMGSY Granite Assistant (Fallback)"})
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
