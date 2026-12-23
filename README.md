# Kindred Mood Detector

A local mood check-in app with a React/Vite frontend and Django backend. VADER classifies messages as positive, negative, or neutral. Check-ins are stored in a local SQLite database so they can be reviewed in History and counted on the Dashboard. No paid APIs or API keys are used.

## Requirements

- Node.js and npm
- Python 3.10 or newer

## First-time setup on Windows

Run these commands in PowerShell from the project root:

```powershell
Copy-Item .env.example .env
py -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
Set-Location backend
.\.venv\Scripts\python.exe manage.py migrate
Set-Location ..\frontend
npm install
```

The included `.env` is for local development and is ignored by Git. Keep your own `.env` private; use `.env.example` as the template if setting up a fresh copy.

## Run the app

Open two PowerShell terminals in the project root.

In the first terminal, start Django:

```powershell
Set-Location backend
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

In the second terminal, start Vite:

```powershell
Set-Location frontend
npm run dev
```

Open the address printed by Vite, normally <http://localhost:5173>. Keep both terminals open. Vite forwards `/api/` requests to Django at port 8000.

## App features and API

- Chat: send a check-in and see its mood, emoji, VADER score, and supportive reply.
- History: review saved messages with their mood and timestamp, or clear all history.
- Dashboard: see positive, negative, and neutral check-in counts.
- `POST /api/chat/`: classify and save a message.
- `GET /api/history/` and `DELETE /api/history/`: list or clear saved messages.
- `GET /api/stats/`: return mood counts.
- `GET /api/suggestion/?mood=positive|negative|neutral`: return a built-in suggestion.

## Project folders

- `frontend`: React chat, history, dashboard, and Vite development proxy
- `backend`: Django API, VADER classifier, SQLite model/migrations, and local virtual environment