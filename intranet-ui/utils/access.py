def get_allowed_sections(role: str):
    role_map = {
        "HR": ["HR"],
        "IT": ["IT"],
        "Compliance": ["Compliance"],
        "Employee": ["Projects"],        # example
        "Admin": ["HR", "IT", "Compliance", "Projects"]
    }
    return role_map.get(role, [])
