import time
import streamlit as st
from datetime import datetime

def auto_refresh(refresh_interval: int, key: str):
    if key not in st.session_state:
        st.session_state[key] = time.time()
        st.session_state[f"{key}_ts"] = datetime.now().strftime("%H:%M:%S")

    if time.time() - st.session_state[key] > refresh_interval:
        st.session_state[key] = time.time()
        st.session_state[f"{key}_ts"] = datetime.now().strftime("%H:%M:%S")
        st.experimental_rerun()

def last_updated(key: str):
    return st.session_state.get(f"{key}_ts", "N/A")
