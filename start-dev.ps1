# Start both FastAPI backend (port 8000) and Next.js frontend (port 3000)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting FastAPI backend on http://127.0.0.1:8000 ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\apps\api'; .\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000"

Write-Host "Starting Next.js frontend on http://localhost:3000 ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\apps\web'; npm.cmd run dev"
