import streamlit as st
from utils.nav import top_nav
from utils.ui import apply_theme
from auth.logout import logout
from auth.session_timeout import enforce_session_timeout

if not st.session_state.get("authenticated"):
    st.switch_page("pages/Login.py")



enforce_session_timeout()

top_col1, top_col2 = st.columns([6, 1])

with top_col2:
    if st.button("🚪 Logout"):
        logout()

st.set_page_config(layout="wide")
apply_theme()
top_nav(current_page="help")

st.markdown("## ❓ Help & Support")

st.markdown("""
- 🖥 IT Helpdesk  
- 🔐 Access Issues  
- 📞 Contact Support  
- 📧 intranet-support-Capital@qualitykiosk.com  
""")

st.markdown("---")

