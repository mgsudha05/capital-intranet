import streamlit as st
from auth.auth_service import authenticate

st.set_page_config(layout="centered")

st.image("assets/qklogo.jpg", width=100)
st.markdown("## 🔐 Capital Markets Intranet Login")

username = st.text_input("Username")
password = st.text_input("Password", type="password")

# ---- Buttons in same row ----
btn_col1, btn_col2 = st.columns([1, 1])

with btn_col1:
    login = st.button("Login", use_container_width=True)

with btn_col2:
    forgot = st.button("Forgot Password?", use_container_width=True)

# ---- Login handling ----
if login:
    user = authenticate(username, password)
    if user:
        st.session_state.authenticated = True
        st.session_state.user = user
        st.success("Login successful")
        st.switch_page("app.py")
    else:
        st.error("Invalid username or password")

# ---- Forgot password handling (mock) ----
if forgot:
    st.info("🔐 Password Reset ")
    reset_user = st.text_input(
        "Enter your mailId to reset password",
        key="reset_user"
    )

    if st.button("Reset Password"):
        st.success(
            f"If user '{reset_user}' exists, a password reset link has been sent (mock)."
        )
