import os
import json
import datetime
import sqlite3
import pandas as pd

# Try importing IBM Cloudant SDK components
try:
    from ibmcloudant.cloudant_v1 import CloudantV1
    from ibm_cloud_sdk_core.authenticators import IAMAuthenticator
    from ibm_cloud_sdk_core import ApiException
    HAS_CLOUDANT = True
except ImportError:
    HAS_CLOUDANT = False

class DBClient:
    def __init__(self):
        self.apikey = os.environ.get("CLOUDANT_APIKEY")
        self.url = os.environ.get("CLOUDANT_URL")
        self.db_name = os.environ.get("CLOUDANT_DB_NAME", "pmgsy_predictions")
        
        self.client = None
        self.use_mock = True
        self.sqlite_db_path = "local_pmgsy_db.db"
        
        if HAS_CLOUDANT and self.apikey and self.url:
            try:
                # Initialize Cloudant Client
                authenticator = IAMAuthenticator(self.apikey)
                self.client = CloudantV1(authenticator=authenticator)
                self.client.set_service_url(self.url)
                
                # Check / create database
                try:
                    self.client.put_database(db=self.db_name).get_result()
                    print(f"IBM Cloudant: Connected. Created or found database '{self.db_name}'")
                except Exception as db_err:
                    # Database might already exist, which is fine
                    print(f"IBM Cloudant: Connected. Database '{self.db_name}' already exists or accessible.")
                
                self.use_mock = False
            except Exception as e:
                print(f"IBM Cloudant connection failed: {e}. Falling back to SQLite mock.")
        else:
            if not HAS_CLOUDANT:
                print("ibmcloudant SDK not installed. Using local SQLite database.")
            else:
                print("IBM Cloudant environment variables missing. Using local SQLite database.")
                
        if self.use_mock:
            self._init_sqlite()

    def _init_sqlite(self):
        """Initialize local SQLite DB for predictions history fallback."""
        conn = sqlite3.connect(self.sqlite_db_path)
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS predictions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT,
                road_length REAL,
                bridge_length REAL,
                sanction_cost REAL,
                expenditure REAL,
                physical_progress REAL,
                state TEXT,
                project_status TEXT,
                predicted_scheme TEXT,
                confidence REAL,
                delay_risk TEXT
            )
        """)
        conn.commit()
        conn.close()
        print(f"Local SQLite: Database initialized at {self.sqlite_db_path}")

    def save_prediction(self, project_data, predicted_scheme, confidence, delay_risk):
        """Save a new project prediction record."""
        timestamp = datetime.datetime.utcnow().isoformat()
        
        record = {
            "timestamp": timestamp,
            "road_length": float(project_data.get("road_length", 0)),
            "bridge_length": float(project_data.get("bridge_length", 0)),
            "sanction_cost": float(project_data.get("sanction_cost", 0)),
            "expenditure": float(project_data.get("expenditure", 0)),
            "physical_progress": float(project_data.get("physical_progress", 0)),
            "state": str(project_data.get("state", "Bihar")),
            "project_status": str(project_data.get("project_status", "In Progress")),
            "predicted_scheme": str(predicted_scheme),
            "confidence": float(confidence),
            "delay_risk": str(delay_risk)
        }
        
        if not self.use_mock:
            # Save to IBM Cloudant
            try:
                response = self.client.post_document(
                    db=self.db_name,
                    document=record
                ).get_result()
                print(f"Saved to IBM Cloudant. ID: {response.get('id')}")
                return response.get('id')
            except Exception as e:
                print(f"Failed to write to Cloudant: {e}. Writing to SQLite instead.")
                # Fallback to SQLite on write failure
                self._save_to_sqlite(record)
        else:
            self._save_to_sqlite(record)
            
        return "local_record"

    def _save_to_sqlite(self, record):
        conn = sqlite3.connect(self.sqlite_db_path)
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO predictions (
                timestamp, road_length, bridge_length, sanction_cost, 
                expenditure, physical_progress, state, project_status, 
                predicted_scheme, confidence, delay_risk
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            record["timestamp"], record["road_length"], record["bridge_length"],
            record["sanction_cost"], record["expenditure"], record["physical_progress"],
            record["state"], record["project_status"], record["predicted_scheme"],
            record["confidence"], record["delay_risk"]
        ))
        conn.commit()
        conn.close()
        print("Record saved to SQLite.")

    def get_history(self, limit=100):
        """Retrieve recent prediction history records."""
        if not self.use_mock:
            try:
                # Query IBM Cloudant (using post_post_changes or post_partition_find etc.)
                # For simplicity, fetch all documents (excluding design docs) sorted by timestamp
                # Note: Default cloudant search using view or post_find
                query = {
                    "selector": {
                        "timestamp": {"$gt": "0"}
                    },
                    "sort": [{"timestamp": "desc"}],
                    "limit": limit
                }
                result = self.client.post_find(
                    db=self.db_name,
                    selector=query["selector"],
                    sort=query["sort"],
                    limit=query["limit"]
                ).get_result()
                
                return result.get("docs", [])
            except Exception as e:
                print(f"Failed to query Cloudant: {e}. Fetching from SQLite history instead.")
                
        # SQLite Query
        conn = sqlite3.connect(self.sqlite_db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("""
            SELECT * FROM predictions ORDER BY timestamp DESC LIMIT ?
        """, (limit,))
        
        rows = cursor.fetchall()
        history = []
        for r in rows:
            history.append({
                "id": r["id"],
                "timestamp": r["timestamp"],
                "road_length": r["road_length"],
                "bridge_length": r["bridge_length"],
                "sanction_cost": r["sanction_cost"],
                "expenditure": r["expenditure"],
                "physical_progress": r["physical_progress"],
                "state": r["state"],
                "project_status": r["project_status"],
                "predicted_scheme": r["predicted_scheme"],
                "confidence": r["confidence"],
                "delay_risk": r["delay_risk"]
            })
        
        conn.close()
        return history

    def get_history_stats(self):
        """Fetch aggregation analytics based on prediction history."""
        history = self.get_history(limit=1000)
        if not history:
            return None
            
        df = pd.DataFrame(history)
        
        stats = {
            "total_predictions": len(df),
            "scheme_counts": df["predicted_scheme"].value_counts().to_dict(),
            "avg_confidence": float(df["confidence"].mean()),
            "risk_counts": df["delay_risk"].value_counts().to_dict(),
            "avg_road_length": float(df["road_length"].mean()),
            "avg_sanction_cost": float(df["sanction_cost"].mean())
        }
        return stats
