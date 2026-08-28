import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://farmer-connect-prod.preview.emergentagent.com").rstrip("/")

@pytest.fixture(scope="session")
def base_url():
    return BASE_URL

@pytest.fixture(scope="session")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s

@pytest.fixture(scope="session")
def auth_token(api_client):
    # Try login with the seeded test farmer
    r = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": "testfarmer@farmerconnect.com",
        "password": "password123"
    })
    if r.status_code == 200:
        return r.json()["token"]
    # Fall back: signup a fresh account
    import uuid as _u
    email = f"TEST_{_u.uuid4().hex[:8]}@fc.com"
    r = api_client.post(f"{BASE_URL}/api/auth/signup", json={
        "name": "Test Farmer",
        "mobile_number": "9999999999",
        "email": email,
        "password": "password123",
        "confirm_password": "password123",
        "village": "TestVillage",
        "district": "TestDistrict",
        "preferred_language": "en"
    })
    assert r.status_code == 200, f"signup failed {r.status_code} {r.text}"
    return r.json()["token"]

@pytest.fixture(scope="session")
def auth_headers(auth_token):
    return {"Authorization": f"Bearer {auth_token}", "Content-Type": "application/json"}
