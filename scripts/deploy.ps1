param(
  [Parameter(Mandatory = $true)]
  [string]$ResourceGroup,

  [string]$Location = "eastus2",

  [Parameter(Mandatory = $true)]
  [string]$StaticWebAppName
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
  throw "Azure CLI is required. Install it first: https://learn.microsoft.com/cli/azure/install-azure-cli"
}

Write-Host "Checking Azure login..."
az account show | Out-Null

Write-Host "Creating resource group if needed..."
az group create --name $ResourceGroup --location $Location | Out-Null

Write-Host "Creating Azure Static Web App..."
Write-Host "The Azure CLI may prompt for GitHub authorization during setup."
az staticwebapp create `
  --name $StaticWebAppName `
  --resource-group $ResourceGroup `
  --location $Location

$hostname = az staticwebapp show `
  --name $StaticWebAppName `
  --resource-group $ResourceGroup `
  --query "defaultHostname" `
  --output tsv

Write-Host "Deployment setup complete."
Write-Host "Site URL: https://$hostname"
Write-Host "Review scripts/cost-guardrails.md and confirm plan type remains Free."
