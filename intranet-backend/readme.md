cd intranet-backend
python -m venv venv
========================
.\venv\Scripts\Activate.ps1
====================
#If PowerShell blocks script execution, run once (admin not required usually):
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
=============================
pip install fastapi uvicorn[standard]
pip freeze > requirements.txt
=========================
