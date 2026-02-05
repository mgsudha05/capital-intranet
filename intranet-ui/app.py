import streamlit as st
from utils.nav import top_nav
from utils.ui import apply_theme
from services.market_service import get_market_indices
from auth.logout import logout
from auth.session_timeout import enforce_session_timeout
#from utils.refresh import auto_refresh,last_updated


if not st.session_state.get("authenticated"):
    st.switch_page("pages/Login.py")


enforce_session_timeout()

top_col1, top_col2 = st.columns([6, 1])

with top_col2:
    if st.button("🚪 Logout"):
        logout()
st.set_page_config(
    page_title="Capital Markets Intranet",
    layout="wide"
)


# Load CSS

with open("assets/theme.css") as f:
    st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)
# Executive Header

user = st.session_state["user"]
st.caption(f"👤 {user['name']} | Role: {user['role']}")


   
header_col1, header_col2 = st.columns([1, 5])

with header_col1:
    st.image("assets/qklogo.jpg", width=90)

with header_col2:
    st.markdown("""
        <h2 style='margin-bottom:0;'>Capital Markets Intranet</h2>
        <p style='color:#4f6f52; margin-top:2px;'>
        QualityKiosk – Internal Enterprise Portal
        </p>
    """, unsafe_allow_html=True)

st.markdown("---")


st.text_input("🔍 Search Forms, Policies, Documents")

st.markdown("")
#Top Navigation Bar
# st.markdown("""
# <div class="navbar">
#     <span class="nav-item">🏠 Home</span>
#     <span class="nav-item">📂 Documents</span>
#     <span class="nav-item">📰 News</span>
#     <span class="nav-item">❓ Help</span>
# </div>
# """, unsafe_allow_html=True)
apply_theme()
#top_nav(show_home=False)
top_nav(current_page="home")
scope_col1, scope_col2, _ = st.columns([1, 1, 4])


# Reuse same refresh interval as news (default 5 min)
refresh_interval = st.session_state.get("global_refresh", 300)
# auto_refresh(refresh_interval, key="home_page_refresh")
# st.caption(f"⏱ Last updated at {last_updated('home_page_refresh')}")


# refresh_interval = 300
# auto_refresh(refresh_interval, key="home_page_refresh")

st.markdown("---")

st.markdown("### 📊 Market Snapshot")

indices = get_market_indices()

col1, col2, col3 = st.columns(3)

def render_tile(col, name, value, change):
    color = "green" if "+" in change else "red"
    col.markdown(f"""
        <div class="card">
            <h4>{name}</h4>
            <h2>{value}</h2>
            <span style="color:{color}; font-weight:600;">{change}</span>
        </div>
    """, unsafe_allow_html=True)

render_tile(col1, "NIFTY 50", indices["NIFTY 50"]["value"], indices["NIFTY 50"]["change"])
render_tile(col2, "SENSEX", indices["SENSEX"]["value"], indices["SENSEX"]["change"])
render_tile(col3, "USD / INR", indices["USD / INR"]["value"], indices["USD / INR"]["change"])



# Top tiles
col1, col2, col3, col4, col5, col6 = st.columns(6)

with col1:
    st.button("⏱ Time Sheets")
with col2:
    st.button("🏖 Time Off")
with col3:
    st.button("💰 Expenses")
with col4:
    st.button("📅 Holidays")
with col5:
    st.button("📇 Directory")
with col6:
    st.button("🖥 Announcements")

st.markdown("---")

# Documents + Calendar
left, right = st.columns([2,1])

# with left:
#     st.markdown("### 📂 Documents")
#     st.markdown("""
#     <div class="card">📄 Request Forms</div>
#     <div class="card">📘 Employee Handbook</div>
#     <div class="card">📑 Policies & Procedures</div>
#     <div class="card">📊 Projects</div>
#     """, unsafe_allow_html=True)

with right:
    st.markdown("### 📅 Calendar")
    st.info("📌 Nov 30 – Compliance Review Meeting")

st.markdown("---")

# What's New
st.markdown("### 📰 What's New")

news1, news2, news3 = st.columns(3)

with news1:
    st.markdown("<div class='card'>📈 Market Strategy Webinar</div>", unsafe_allow_html=True)
with news2:
    st.markdown("<div class='card'>🏡 Work From Home Policy Update</div>", unsafe_allow_html=True)
with news3:
    st.markdown("<div class='card'>🍽 Lunch & Learn Session</div>", unsafe_allow_html=True)
