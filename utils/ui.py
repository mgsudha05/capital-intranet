import streamlit as st

def apply_theme():
    st.set_page_config(layout="wide")
    with open("assets/theme.css") as f:
        st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)
