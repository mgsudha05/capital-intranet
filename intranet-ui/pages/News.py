# import streamlit as st
# from utils.nav import top_nav
# from utils.ui import apply_theme

# st.set_page_config(layout="wide")

# st.markdown("## 📰 Capital Markets News")

# st.info("📈 Market opens higher amid global cues")
# st.info("🏦 RBI policy update expected this week")
# st.info("🌍 US Fed commentary impacts Asian markets")

# st.set_page_config(layout="wide")
# apply_theme()
# top_nav()
# st.markdown("---")

# st.markdown("## 📰 Capital Markets News")

# import streamlit as st
# from utils.ui import apply_theme
# from utils.nav import top_nav
# from services.news_service import get_market_news
# from utils.refresh import auto_refresh
# import time



# apply_theme()
# top_nav()
# st.markdown("---")

# st.markdown("## 📰 Live Capital Markets News")

# # 🔄 Auto-refresh controls (NEW)
# refresh_col1, refresh_col2 = st.columns([1, 5])

# with refresh_col1:
#     refresh_interval = st.selectbox(
#         "Refresh",
#         options=[60, 120, 300, 600],
#         index=2,
#         format_func=lambda x: f"{x//60} min"
#     )
# st.session_state["global_refresh"] = refresh_interval
# auto_refresh(refresh_interval, key="news_refresh")

# # 🔄 Trigger auto refresh (NEW)
# #st.autorefresh(interval=refresh_interval * 1000, key="news_refresh")

# # Auto-refresh fallback
# if "last_refresh" not in st.session_state:
#     st.session_state.last_refresh = time.time()

# if time.time() - st.session_state.last_refresh > refresh_interval:
#     st.session_state.last_refresh = time.time()
#     st.experimental_rerun()

# st.caption(f"Last refreshed automatically every {refresh_interval//60} minutes")

# with st.spinner("Fetching latest market news..."):
#     try:
#         articles = get_market_news()

#         for article in articles:
#             with st.container():
#                 st.markdown(f"### {article['title']}")
#                 if article.get("description"):
#                     st.write(article["description"])
#                 if article.get("source"):
#                     st.caption(f"Source: {article['source']['name']}")
#                 st.markdown("---")

#     except Exception as e:
#         st.error("Unable to fetch news at the moment.")


# import streamlit as st
# from utils.ui import apply_theme
# from utils.nav import top_nav
# from services.news_service import get_market_news

# apply_theme()
# top_nav()
# st.markdown("---")

# st.markdown("## 📰 Capital Markets News")

# # 🔄 Scope toggle (ONLY HERE)
# scope = st.radio(
#     "Market Scope",
#     ["India", "Global"],
#     horizontal=True
# )

# st.caption(f"Showing **{scope}** business news")

# st.markdown("---")

# with st.spinner("Fetching latest news..."):
#     try:
#         articles = get_market_news(scope)

#         if not articles:
#             st.warning("No news available at the moment.")
#         else:
#             for article in articles:
#                 st.markdown(f"### {article['title']}")
#                 if article.get("description"):
#                     st.write(article["description"])
#                 if article.get("source"):
#                     st.caption(f"Source: {article['source']['name']}")
#                 st.markdown("---")

#     except Exception as e:
#         st.error(f"Error fetching news: {e}")


import streamlit as st
from utils.ui import apply_theme
from utils.nav import top_nav
from services.news_service import get_market_news
from auth.logout import logout
from utils.refresh import auto_refresh, last_updated
from auth.session_timeout import enforce_session_timeout

if not st.session_state.get("authenticated"):
    st.switch_page("pages/Login.py")
enforce_session_timeout()
top_col1, top_col2 = st.columns([6, 1])

with top_col2:
    if st.button("🚪 Logout"):
        logout()
apply_theme()
top_nav(current_page="news")

st.markdown("---")

st.markdown("## 📰 Capital Markets News")

# 🔄 Market scope toggle (ONLY HERE)
scope = st.radio(
    "Market Scope",
    ["India", "Global"],
    horizontal=True
)

# 🔄 Refresh control
refresh_interval = st.selectbox(
    "Refresh",
    options=[60, 120, 300, 600],
    index=2,
    format_func=lambda x: f"{x//60} min"
)

auto_refresh(refresh_interval, key="news_refresh")

st.caption(f"⏱ Last updated at {last_updated('news_refresh')}")

st.markdown("---")
st.caption(f"Showing **{scope}** market news")

# 🔎 Search within news (NEW)
search_text = st.text_input(
    "🔎 Search within news (title / description / source)",
    placeholder="e.g., SEBI, RBI, NIFTY, Fed, earnings..."
).strip().lower()

with st.spinner("Fetching latest news..."):
    try:
        articles = get_market_news(scope)
        if search_text:
         def match(a):
          title = (a.get("title") or "").lower()
          desc = (a.get("description") or "").lower()
          source = ((a.get("source") or {}).get("name") or "").lower()
          return search_text in title or search_text in desc or search_text in source
         articles = [a for a in articles if match(a)]
        if not articles:
            st.warning("No matching news found. Try a different keyword.")
        else:
            for article in articles:
                st.markdown(f"### {article['title']}")
                if article.get("description"):
                    st.write(article["description"])
                if article.get("source"):
                    st.caption(f"Source: {article['source']['name']}")
                st.markdown("---")

    except Exception as e:
        st.error(f"Error fetching news: {e}")

  # ✅ Filter articles locally (NEW)
if search_text:
    def match(a):
        title = (a.get("title") or "").lower()
        desc = (a.get("description") or "").lower()
        source = ((a.get("source") or {}).get("name") or "").lower()
        return search_text in title or search_text in desc or search_text in source

    articles = [a for a in articles if match(a)]



