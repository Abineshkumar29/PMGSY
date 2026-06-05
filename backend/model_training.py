import pandas as pd
import numpy as np
import os
import joblib
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder, LabelEncoder
from sklearn.pipeline import Pipeline
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix

# Classifiers
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from xgboost import XGBClassifier
from lightgbm import LGBMClassifier

from synthetic_data_generator import generate_pmgsy_data

def train_and_evaluate_models(dataset_path="pmgsy_dataset.csv"):
    # Ensure dataset exists
    if not os.path.exists(dataset_path):
        print("Dataset not found. Generating synthetic PMGSY data...")
        df = generate_pmgsy_data(n_samples=6000, output_path=dataset_path)
    else:
        df = pd.read_csv(dataset_path)
        print(f"Loaded existing dataset from {dataset_path} with {len(df)} records.")
        
    # Feature columns and targets
    feature_cols = [
        "road_length", "bridge_length", "sanction_cost", 
        "expenditure", "physical_progress", "state", "project_status"
    ]
    
    X = df[feature_cols]
    y_scheme = df["scheme"]
    y_risk = df["delay_risk"]
    
    # Target Encoding
    le_scheme = LabelEncoder()
    y_scheme_encoded = le_scheme.fit_transform(y_scheme)
    
    le_risk = LabelEncoder()
    y_risk_encoded = le_risk.fit_transform(y_risk)
    
    # Preprocessing Pipeline
    num_cols = ["road_length", "bridge_length", "sanction_cost", "expenditure", "physical_progress"]
    cat_cols = ["state", "project_status"]
    
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), num_cols),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cat_cols)
        ]
    )
    
    # Split scheme dataset
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_scheme_encoded, test_size=0.2, random_state=42, stratify=y_scheme_encoded
    )
    
    print("\n" + "="*50)
    print("TRAINING SCHEME CLASSIFICATION MODELS")
    print("="*50)
    
    models = {
        "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42),
        "Decision Tree": DecisionTreeClassifier(random_state=42),
        "Random Forest": RandomForestClassifier(n_estimators=100, random_state=42),
        "XGBoost": XGBClassifier(random_state=42, use_label_encoder=False, eval_metric='mlogloss'),
        "LightGBM": LGBMClassifier(random_state=42, verbose=-1)
    }
    
    results = {}
    best_acc = 0.0
    best_model_name = None
    best_pipeline = None
    
    for name, clf in models.items():
        # Build pipeline
        pipeline = Pipeline(steps=[
            ("preprocessor", preprocessor),
            ("classifier", clf)
        ])
        
        # Fit model
        pipeline.fit(X_train, y_train)
        
        # Predict
        y_pred = pipeline.predict(X_test)
        
        # Calculate metrics
        acc = accuracy_score(y_test, y_pred)
        precision, recall, f1, _ = precision_recall_fscore_support(
            y_test, y_pred, average="weighted"
        )
        
        results[name] = {
            "Accuracy": acc,
            "Precision": precision,
            "Recall": recall,
            "F1-Score": f1
        }
        
        print(f"\n{name} Results:")
        print(f"  Accuracy:  {acc:.4f}")
        print(f"  Precision: {precision:.4f}")
        print(f"  Recall:    {recall:.4f}")
        print(f"  F1-Score:  {f1:.4f}")
        
        if acc > best_acc:
            best_acc = acc
            best_model_name = name
            best_pipeline = pipeline
            
    print("\n" + "="*50)
    print("MODEL COMPARISON SUMMARY")
    print("="*50)
    summary_df = pd.DataFrame(results).T
    print(summary_df)
    
    print(f"\nBest Performing Model: {best_model_name} (Accuracy: {best_acc:.4f})")
    
    # Save the best model, preprocessor, and label encoder
    model_data = {
        "pipeline": best_pipeline,
        "label_encoder": le_scheme,
        "model_name": best_model_name,
        "feature_names": feature_cols,
        "num_cols": num_cols,
        "cat_cols": cat_cols
    }
    joblib.dump(model_data, "best_model.joblib")
    print("Saved best scheme classifier to 'best_model.joblib'")
    
    # ----------------------------------------------------
    # Train Project Risk Predictor
    # ----------------------------------------------------
    print("\n" + "="*50)
    print("TRAINING DELAY RISK CLASSIFICATION MODEL")
    print("="*50)
    
    X_train_r, X_test_r, y_train_r, y_test_r = train_test_split(
        X, y_risk_encoded, test_size=0.2, random_state=42, stratify=y_risk_encoded
    )
    
    # We will use Random Forest for Risk Prediction
    risk_clf = RandomForestClassifier(n_estimators=100, random_state=42)
    risk_pipeline = Pipeline(steps=[
        ("preprocessor", preprocessor),
        ("classifier", risk_clf)
    ])
    
    risk_pipeline.fit(X_train_r, y_train_r)
    y_pred_r = risk_pipeline.predict(X_test_r)
    
    risk_acc = accuracy_score(y_test_r, y_pred_r)
    print(f"Risk Classifier (Random Forest) Accuracy: {risk_acc:.4f}")
    
    risk_model_data = {
        "pipeline": risk_pipeline,
        "label_encoder": le_risk,
        "feature_names": feature_cols
    }
    joblib.dump(risk_model_data, "risk_model.joblib")
    print("Saved delay risk classifier to 'risk_model.joblib'")
    
    # ----------------------------------------------------
    # Save Metadata for Analytics
    # ----------------------------------------------------
    # Generate some quick summary statistics to be used by the Flask app
    # for rendering static indicators if database is empty or not in use.
    states_stats = df.groupby("state").agg(
        total_projects=("scheme", "count"),
        avg_cost=("sanction_cost", "mean"),
        avg_len=("road_length", "mean"),
        completion_rate=("physical_progress", lambda x: (x == 100).mean() * 100),
        high_risk_rate=("delay_risk", lambda x: (x == "High").mean() * 100)
    ).reset_index().to_dict(orient="records")
    
    scheme_stats = df["scheme"].value_counts().to_dict()
    
    # Save these metrics for app initialization
    analytics_metadata = {
        "total_projects": len(df),
        "avg_cost": float(df["sanction_cost"].mean()),
        "avg_length": float(df["road_length"].mean()),
        "avg_progress": float(df["physical_progress"].mean()),
        "scheme_distribution": scheme_stats,
        "state_statistics": states_stats,
        "delay_risk_distribution": df["delay_risk"].value_counts().to_dict()
    }
    joblib.dump(analytics_metadata, "analytics_metadata.joblib")
    print("Saved analytics metadata summary to 'analytics_metadata.joblib'")

if __name__ == "__main__":
    train_and_evaluate_models()
