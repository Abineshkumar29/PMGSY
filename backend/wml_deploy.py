import os
import joblib

try:
    from ibm_watson_machine_learning import APIClient
    HAS_WML = True
except ImportError:
    HAS_WML = False

def deploy_to_wml():
    print("="*60)
    print("IBM WATSON MACHINE LEARNING DEPLOYMENT SCRIPT")
    print("="*60)
    
    if not HAS_WML:
        print("\n[WARNING] 'ibm-watson-machine-learning' package not installed.")
        print("To install, run: pip install ibm-watson-machine-learning")
        print("Returning mock deployment details...")
        return get_mock_deployment()
        
    apikey = os.environ.get("WML_APIKEY")
    url = os.environ.get("WML_URL", "https://us-south.ml.cloud.ibm.com")
    space_id = os.environ.get("WML_SPACE_ID")
    
    if not apikey or not space_id:
        print("\n[INFO] Missing WML environment variables: WML_APIKEY, WML_SPACE_ID")
        print("To deploy to live IBM Cloud WML, configure these variables in your environment.")
        print("\nGenerating mock deployment details for local configuration...")
        return get_mock_deployment()
        
    try:
        # 1. Authenticate with IBM Cloud
        wml_credentials = {
            "url": url,
            "apikey": apikey
        }
        client = APIClient(wml_credentials)
        
        # 2. Set default deployment space
        client.set.default_space(space_id)
        print(f"Connected to IBM WML. Space ID '{space_id}' selected.")
        
        # 3. Model specifications
        # Load local best model to verify it exists
        model_name = "best_model.joblib"
        if not os.path.exists(model_name):
            print(f"Error: Trained model '{model_name}' not found. Please run training first.")
            return None
            
        print(f"Publishing '{model_name}' to IBM Watson Machine Learning repository...")
        
        # Define metadata for the model
        model_props = {
            client.repository.ModelMetaNames.NAME: "PMGSY_Scheme_Classifier",
            client.repository.ModelMetaNames.TYPE: "scikit-learn_1.3",
            client.repository.ModelMetaNames.SOFTWARE_SPEC_UID: client.software_specifications.get_id_by_name("runtime-23.1-py3.10")
        }
        
        # Store model in repository
        model_details = client.repository.store_model(
            model=model_name,
            meta_props=model_props
        )
        model_uid = client.repository.get_model_id(model_details)
        print(f"Model successfully stored in WML. Model UID: {model_uid}")
        
        # 4. Create online prediction deployment
        print("Creating online deployment (web service endpoint) on IBM Cloud...")
        deployment_props = {
            client.deployments.ConfigurationMetaNames.NAME: "PMGSY_Scheme_Classifier_Deployment",
            client.deployments.ConfigurationMetaNames.ONLINE: {}
        }
        
        deployment_details = client.deployments.create(
            artifact_uid=model_uid,
            meta_props=deployment_props
        )
        
        deployment_uid = client.deployments.get_uid(deployment_details)
        scoring_endpoint = client.deployments.get_scoring_href(deployment_details)
        
        print("\n" + "="*50)
        print("DEPLOYMENT SUCCESSFUL!")
        print("="*50)
        print(f"Deployment UID: {deployment_uid}")
        print(f"Scoring Endpoint URL:\n{scoring_endpoint}")
        print("="*50)
        
        return {
            "deployment_uid": deployment_uid,
            "scoring_url": scoring_endpoint,
            "status": "Active"
        }
        
    except Exception as e:
        print(f"\n[ERROR] Failed to deploy model to IBM WML: {e}")
        return None

def get_mock_deployment():
    mock_url = "https://us-south.ml.cloud.ibm.com/ml/v4/deployments/pmgsy-classifier-v1/predictions"
    print("\n--- MOCK DEPLOYMENT DETAILS (For demonstration) ---")
    print(f"Deployment Name: PMGSY_Scheme_Classifier_Deployment")
    print(f"Status:          Active (Mocked Local)")
    print(f"Scoring URL:     {mock_url}")
    print("----------------------------------------------------\n")
    return {
        "deployment_uid": "mock-wml-uid-998877",
        "scoring_url": mock_url,
        "status": "Mocked"
    }

if __name__ == "__main__":
    deploy_to_wml()
