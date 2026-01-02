import streamlit as st

def logout():
    st.session_state.clear()
    st.switch_page("pages/Login.py")
