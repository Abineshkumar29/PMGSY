#!/bin/bash

# ==============================================================================
# IBM CLOUD CODE ENGINE DEPLOYMENT SCRIPT
# ==============================================================================
# This script guides you through deploying the containerized PMGSY Project Classifier
# directly onto IBM Cloud Code Engine.
# ==============================================================================

# Exit on any error
set -e

echo "=================================================================="
echo "          IBM Cloud Code Engine Deployment Assistant              "
echo "=================================================================="

# Check if IBM Cloud CLI is installed
if ! command -v ibmcloud &> /dev/null; then
    echo "[ERROR] IBM Cloud CLI (ibmcloud) is not installed."
    echo "Please download it from: https://cloud.ibm.com/docs/cli"
    exit 1
fi

# 1. Login to IBM Cloud
echo -e "\n[Step 1] Logging in to IBM Cloud..."
ibmcloud login --apikey "f1de4af5-2b73-48b7-92b5-e7aff6e3cc98" -a https://cloud.ibm.com

# 2. Target Resource Group
echo -e "\n[Step 2] Targeting Resource Group..."
ibmcloud target -g Default

# 3. Install/Update Code Engine Plugin
echo -e "\n[Step 3] Checking Code Engine CLI Plugin..."
if ! ibmcloud plugin list | grep -q "code-engine"; then
    echo "Installing Code Engine plugin..."
    ibmcloud plugin install code-engine
else
    echo "Code Engine plugin is already installed."
fi

# 4. Target/Create Code Engine Project
PROJECT_NAME="pmgsy-intelligence-project"
echo -e "\n[Step 4] Configuring Code Engine Project..."
if ! ibmcloud ce project get --name "$PROJECT_NAME" &> /dev/null; then
    echo "Creating new Code Engine project: $PROJECT_NAME..."
    ibmcloud ce project create --name "$PROJECT_NAME"
else
    echo "Project '$PROJECT_NAME' already exists."
fi
ibmcloud ce project select --name "$PROJECT_NAME"

# 5. Build and Deploy directly from Source Code (Serverless Build)
# Code Engine will upload the local folder, build the container using the Dockerfile,
# save it in an IBM-managed registry, and deploy it to a serverless endpoint.
echo -e "\n[Step 5] Building and Deploying Application to Code Engine..."
echo "This compiles the frontend assets, installs python libraries, and starts the server."

ibmcloud ce app create \
    --name "pmgsy-classifier-app" \
    --build-source . \
    --port 5000 \
    --min-scale 0 \
    --max-scale 2 \
    --env CLOUDANT_APIKEY="<your-cloudant-apikey>" \
    --env CLOUDANT_URL="<your-cloudant-url>" \
    --env WATSONX_APIKEY="<your-watsonx-apikey>" \
    --env WATSONX_PROJECT_ID="<your-watsonx-project-id>"

# 6. Retrieve App Endpoint URL
echo -e "\n=================================================================="
echo "DEPLOYMENT COMPLETE!"
echo "=================================================================="
URL=$(ibmcloud ce app get --name "pmgsy-classifier-app" --format json | grep -o '"url": "[^"]*' | grep -o '[^"]*$')
echo "Serverless App URL: $URL"
echo "=================================================================="
