# ==============================================================================
# IBM CLOUD CODE ENGINE DEPLOYMENT SCRIPT (POWERSHELL)
# ==============================================================================
# This script guides you through deploying the containerized PMGSY Project Classifier
# directly onto IBM Cloud Code Engine using native Windows PowerShell.
# ==============================================================================

Clear-Host
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "          IBM Cloud Code Engine Deployment Assistant (PowerShell)  " -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan

# Check if IBM Cloud CLI is installed
if (!(Get-Command ibmcloud -ErrorAction SilentlyContinue)) {
    Write-Error "IBM Cloud CLI (ibmcloud) is not installed."
    Write-Host "Please download it from: https://cloud.ibm.com/docs/cli" -ForegroundColor Yellow
    exit
}

# 1. Login to IBM Cloud
Write-Host "`n[Step 1] Logging in to IBM Cloud..." -ForegroundColor Yellow
ibmcloud login --apikey "f1de4af5-2b73-48b7-92b5-e7aff6e3cc98" -a https://cloud.ibm.com

# 2. Target Resource Group
Write-Host "`n[Step 2] Targeting Resource Group..." -ForegroundColor Yellow
ibmcloud target -g Default

# 3. Install/Update Code Engine Plugin
Write-Host "`n[Step 3] Checking Code Engine CLI Plugin..." -ForegroundColor Yellow
$plugins = ibmcloud plugin list
if ($plugins -notmatch "code-engine") {
    Write-Host "Installing Code Engine plugin..." -ForegroundColor Cyan
    ibmcloud plugin install code-engine -f
} else {
    Write-Host "Code Engine plugin is already installed." -ForegroundColor Green
}

# 4. Target/Create Code Engine Project
$projectName = "pmgsy-intelligence-project"
Write-Host "`n[Step 4] Configuring Code Engine Project..." -ForegroundColor Yellow
$projectCheck = ibmcloud ce project get --name $projectName *>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Creating new Code Engine project: $projectName..." -ForegroundColor Cyan
    ibmcloud ce project create --name $projectName
} else {
    Write-Host "Project '$projectName' already exists." -ForegroundColor Green
}
ibmcloud ce project select --name $projectName

# 5. Build and Deploy directly from Source Code (Serverless Build)
Write-Host "`n[Step 5] Building and Deploying Application to Code Engine..." -ForegroundColor Yellow
Write-Host "This compiles the frontend assets, installs python libraries, and starts the server." -ForegroundColor Gray

ibmcloud ce app create `
    --name "pmgsy-classifier-app" `
    --build-source . `
    --port 5000 `
    --min-scale 0 `
    --max-scale 2

# 6. Retrieve App Endpoint URL
Write-Host "`n==================================================================" -ForegroundColor Green
Write-Host "DEPLOYMENT COMPLETE!" -ForegroundColor Green
Write-Host "==================================================================" -ForegroundColor Green
$appDetails = ibmcloud ce app get --name "pmgsy-classifier-app" --format json | ConvertFrom-Json
Write-Host "Serverless App URL: $($appDetails.status.url)" -ForegroundColor Green
Write-Host "==================================================================" -ForegroundColor Green
