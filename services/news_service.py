import requests

API_KEY = "7237135035024d5bb4829e217ca4a462"

def get_market_news(scope="India"):
    if scope == "India":
        # Reliable India business news
        url = "https://newsapi.org/v2/everything"
        params = {
            "q": "India stock market OR NSE OR BSE OR Sensex OR Nifty",
            "language": "en",
            "sortBy": "publishedAt",
            "pageSize": 10,
            "apiKey": API_KEY
        }
    else:
        # Global business news
        url = "https://newsapi.org/v2/top-headlines"
        params = {
            "category": "business",
            "language": "en",
            "pageSize": 10,
            "apiKey": API_KEY
        }

    response = requests.get(url, params=params, timeout=10)
    response.raise_for_status()
    return response.json().get("articles", [])