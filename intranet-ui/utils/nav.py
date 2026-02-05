import streamlit as st

# def top_nav():
#     c1, c2, c3, c4 = st.columns([1, 1, 1, 1])

#     with c1:
#         if st.button("🏠 Home", use_container_width=True):
#             st.switch_page("app.py")

#     with c2:
#         if st.button("📂 Documents", use_container_width=True):
#             st.switch_page("pages/DocumentManager.py")

#     with c3:
#         if st.button("📰 News", use_container_width=True):
#             st.switch_page("pages/News.py")

#     with c4:
#         if st.button("❓ Help", use_container_width=True):
#             st.switch_page("pages/Help.py")



# def top_nav(show_home=True):
#     cols = st.columns(4 if show_home else 3)

#     idx = 0
#     if show_home:
#         with cols[idx]:
#             if st.button("🏠 Home", use_container_width=True):
#                 st.switch_page("app.py")
#         idx += 1

#     with cols[idx]:
#         if st.button("📂 Documents", use_container_width=True):
#             st.switch_page("pages/DocumentManager.py")

#     with cols[idx + 1]:
#         if st.button("📰 News", use_container_width=True):
#             st.switch_page("pages/News.py")

#     with cols[idx + 2]:
#         if st.button("❓ Help", use_container_width=True):
#             st.switch_page("pages/Help.py")


# def nav_button(label, target, active=False):
#     if active:
#         st.markdown(
#             f"""
#             <div style="
#                 background-color:#e8f5e9;
#                 padding:10px;
#                 border-radius:8px;
#                 text-align:center;
#                 font-weight:600;
#                 color:#1b5e20;
#                 border:1px solid #a5d6a7;
#             ">
#                 {label}
#             </div>
#             """,
#             unsafe_allow_html=True
#         )
#     else:
#         if st.button(label, use_container_width=True):
#             st.switch_page(target)


# def top_nav(current_page: str):
#     """
#     current_page: 'home' | 'documents' | 'news' | 'help'
#     """

#     show_home = current_page != "home"
#     cols = st.columns(4 if show_home else 3)

#     idx = 0
#     if show_home:
#         with cols[idx]:
#             nav_button("🏠 Home", "app.py", active=False)
#         idx += 1

#     with cols[idx]:
#         nav_button(
#             "📂 Documents",
#             "pages/Documents.py",
#             active=current_page == "documents"
#         )

#     with cols[idx + 1]:
#         nav_button(
#             "📰 News",
#             "pages/News.py",
#             active=current_page == "news"
#         )

#     with cols[idx + 2]:
#         nav_button(
#             "❓ Help",
#             "pages/Help.py",
#             active=current_page == "help"
#         )

import streamlit as st

def nav_btn(label, target):
    if st.button(label, use_container_width=True):
        st.switch_page(target)

def top_nav(current_page: str):
    """
    current_page: 'home' | 'documents' | 'news' | 'help'
    """

    buttons = []

    if current_page != "home":
        buttons.append(("🏠 Home", "app.py"))

    if current_page != "documents":
        buttons.append(("📂 Documents", "pages/DocumentManager.py"))

    if current_page != "news":
        buttons.append(("📰 News", "pages/News.py"))

    if current_page != "help":
        buttons.append(("❓ Help", "pages/Help.py"))

    cols = st.columns(len(buttons))

    for col, (label, target) in zip(cols, buttons):
        with col:
            nav_btn(label, target)
