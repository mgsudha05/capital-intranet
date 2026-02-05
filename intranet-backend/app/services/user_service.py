from app.core.db import get_conn
from app.core.security import hash_password, verify_password

def create_user(email: str, name: str, password: str, role: str = "Employee"):
    conn = get_conn()
    cur = conn.cursor()
    pw_hash = hash_password(password)

    try:
        cur.execute(
            "INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)",
            (email.lower(), name.strip(), pw_hash, role),
        )
        conn.commit()
        user_id = cur.lastrowid
        return {"id": user_id, "email": email.lower(), "name": name.strip(), "role": role}
    finally:
        conn.close()

def get_user_by_email(email: str):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("SELECT * FROM users WHERE email = ?", (email.lower(),))
    row = cur.fetchone()
    conn.close()
    return dict(row) if row else None

def authenticate(email: str, password: str):
    user = get_user_by_email(email)
    if not user:
        return None
    if not verify_password(password, user["password_hash"]):
        return None
    return {"id": user["id"], "email": user["email"], "name": user["name"], "role": user["role"]}
