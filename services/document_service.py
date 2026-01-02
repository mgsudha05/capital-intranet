import os

def save_file_to_folder(uploaded_file, folder_path: str) -> str:
    os.makedirs(folder_path, exist_ok=True)
    target_path = os.path.join(folder_path, uploaded_file.name)
    with open(target_path, "wb") as f:
        f.write(uploaded_file.getbuffer())
    return target_path

def get_file_bytes(file_path: str) -> bytes:
    with open(file_path, "rb") as f:
        return f.read()

def delete_file(file_path: str):
    if os.path.exists(file_path):
        os.remove(file_path)
