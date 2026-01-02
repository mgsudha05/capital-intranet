from auth.users import USERS

def authenticate(username, password):
    user = USERS.get(username)
    if not user:
        return None

    if user["password"] == password:
        return {
            "username": username,
            "name": user["name"],
            "role": user["role"]
        }
    return None
