Capital Markets Intranet – MVP
(Streamlit-based Document Management System)
1️⃣ Overview
This repository contains the MVP (Minimum Viable Product) of the Capital Markets Intranet Application, built using Python and Streamlit.
The application enables:
•	Internal document management
•	Folder-based organization
•	Upload / download documents
•	Role-based actions (Admin / Employee)
This MVP is intentionally lightweight and does not include a separate backend, database, or React UI.

2️⃣ Technology Stack (Current MVP)
Layer	Technology
UI	Streamlit (Python)
Backend	Embedded Python logic
Database	❌ Not used
File Storage	Local File System
Authentication	Session-based
IDE	VS Code (optional)

3️⃣ System Requirements
Mandatory
•	Python 3.9+ (Recommended: Python 3.10 or 3.11)
•	Streamlit
Optional (Recommended)
•	VS Code (for editing and running the app)
❌ React, Node.js, MySQL, Docker are NOT required for MVP.


4️⃣ Project Structure (Simplified)
capital_intranet/
│
├── app.py                  # Main Streamlit entry point
├── pages/
│   ├── Login.py
│   ├── Documents.py
│   └── News.py
│
├── services/
│   ├── folder_service.py
│   └── document_service.py
│
├── utils/
│   ├── nav.py
│   └── ui.py
│
├── auth/
│   ├── login.py
│   ├── logout.py
│   └── session_timeout.py
│
├── documents/
│   └── uploads/            # Stored documents
│
└── requirements.txt




5️⃣ Installation Steps
🔹 Step 1: Install Python
Download from:
https://www.python.org/downloads/
Verify installation:
python --version

🔹 Step 2: (Recommended) Create Virtual Environment
python -m venv venv
Activate:
Windows
venv\Scripts\activate
🔹 Step 3: Upgrade pip
python -m pip install --upgrade pip

🔹 Step 4: Install Required Libraries
pip install streamlit
OR using requirements file:
pip install -r requirements.txt
Verify:
streamlit --version

6️⃣ Running the Application
From the project root directory:
streamlit run app.py
You should see:
Local URL: http://localhost:8501
Open the URL in your browser.

7️⃣ User Roles (MVP)
Role	Capabilities
Admin	Upload, download, delete folders/files
Employee	Upload, download files
Future	RBAC via backend (planned)

8️⃣ Storage Strategy (MVP)
•	Documents are stored on the local file system
•	Path structure:
documents/uploads/<category>/<folder>/<file>
❌ Files are not stored in any database

9️⃣ MVP Scope (Frozen)
Included
•	Document categories
•	Folder-based organization
•	Upload / download
•	Folder-level search
•	Admin delete
•	Streamlit UI
Not Included
•	React UI
•	Database-backed metadata
•	SSO / AD integration
•	Versioning
•	Bulk operations





🔮 Future Roadmap (Planned)
Phase	Enhancement
Phase 1	Backend APIs (FastAPI)
Phase 2	Metadata DB (PostgreSQL/MySQL)
Phase 3	React UI
Phase 4	SSO / AD
Phase 5	Object Storage (S3 / Blob)


