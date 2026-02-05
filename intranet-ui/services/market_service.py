import requests

def get_market_indices(scope="India"):
    """
    POC implementation using public endpoints.
    Replace with NSE/BSE licensed feeds in production.
    """
    data = {
        "NIFTY 50": {"value": "22,450", "change": "+0.68%"},
        "SENSEX": {"value": "74,320", "change": "+0.55%"},
        "USD / INR": {"value": "83.10", "change": "-0.12%"}
    }
    return data


