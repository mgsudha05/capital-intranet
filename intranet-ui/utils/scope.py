import streamlit as st

def get_market_scope():
    if "market_scope" not in st.session_state:
        st.session_state.market_scope = "India"
    return st.session_state.market_scope

def set_market_scope(scope: str):
    st.session_state.market_scope = scope
