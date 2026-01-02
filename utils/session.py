import streamlit as st

def get_user_role():
    if "role" not in st.session_state:
        st.session_state.role = "Trader"
    return st.session_state.role
