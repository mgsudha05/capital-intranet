import time
import streamlit as st

SESSION_TIMEOUT = 15 * 60  # 15 minutes

def enforce_session_timeout():
    now = time.time()

    if "last_activity" not in st.session_state:
        st.session_state.last_activity = now

    if now - st.session_state.last_activity > SESSION_TIMEOUT:
        st.session_state.clear()
        st.warning("Session expired. Please login again.")
        st.switch_page("pages/Login.py")

    st.session_state.last_activity = now
