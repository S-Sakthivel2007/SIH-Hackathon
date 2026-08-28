"""Comprehensive backend test suite for Farmer Connect API."""
import os
import uuid
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://farmer-connect-prod.preview.emergentagent.com").rstrip("/")


# ---------------- Auth ----------------
class TestAuth:
    def test_login_seeded_farmer(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "testfarmer@farmerconnect.com",
            "password": "password123"
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert data.get("success") is True
        assert "token" in data
        assert data["user"]["email"] == "testfarmer@farmerconnect.com"
        assert data["user"]["farmer_id"].startswith("FRM")

    def test_login_bad_password(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "testfarmer@farmerconnect.com",
            "password": "wrongpass1"
        })
        assert r.status_code == 401

    def test_signup_creates_account_and_farmer_id(self, api_client):
        email = f"TEST_{uuid.uuid4().hex[:8]}@fc.com"
        r = api_client.post(f"{BASE_URL}/api/auth/signup", json={
            "name": "Auto Test",
            "mobile_number": "9000000001",
            "email": email,
            "password": "password123",
            "confirm_password": "password123",
            "village": "V", "district": "D",
            "preferred_language": "en"
        })
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["user"]["farmer_id"].startswith("FRM")
        # Verify welcome notification was created
        h = {"Authorization": f"Bearer {d['token']}"}
        n = requests.get(f"{BASE_URL}/api/notifications", headers=h)
        assert n.status_code == 200
        notifs = n.json()["notifications"]
        assert any(nn["type"] == "WELCOME" for nn in notifs)

    def test_me_endpoint(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/auth/me", headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["user"]["email"]

    def test_me_requires_token(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401


# ---------------- Master data ----------------
class TestMasterData:
    def test_centres(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/centres")
        assert r.status_code == 200
        cs = r.json()["centres"]
        assert len(cs) >= 4
        assert all("code_prefix" in c for c in cs)

    def test_commodities(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/commodities")
        assert r.status_code == 200
        assert len(r.json()["commodities"]) >= 5

    def test_slots(self, api_client):
        centres = api_client.get(f"{BASE_URL}/api/centres").json()["centres"]
        centre_id = centres[0]["id"]
        r = api_client.get(f"{BASE_URL}/api/slots", params={"centre_id": centre_id})
        assert r.status_code == 200
        assert len(r.json()["slots"]) > 0


# ---------------- Booking Flow ----------------
class TestBookingFlow:
    def test_end_to_end_booking(self, api_client, auth_headers):
        # get centres
        centres = api_client.get(f"{BASE_URL}/api/centres").json()["centres"]
        commodities = api_client.get(f"{BASE_URL}/api/commodities").json()["commodities"]
        centre = centres[0]
        slots = api_client.get(f"{BASE_URL}/api/slots", params={"centre_id": centre["id"]}).json()["slots"]
        available = [s for s in slots if s.get("status") == "AVAILABLE" and s.get("booked_count", 0) < s.get("capacity", 10)]
        assert available, "No available slots"
        slot = available[0]
        commodity = commodities[0]

        payload = {
            "centre_id": centre["id"],
            "slot_id": slot["id"],
            "commodity_id": commodity["id"],
            "commodity_name": commodity["name"],
            "quantity": 25.0,
            "quantity_unit": "kg"
        }
        r = api_client.post(f"{BASE_URL}/api/bookings/create-atomic", headers=auth_headers, json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["token_number"].startswith(centre["code_prefix"])
        booking_id = d["booking_id"]
        token = d["token_number"]

        # Verify GET my-bookings persists
        mb = api_client.get(f"{BASE_URL}/api/bookings/my-bookings", headers=auth_headers)
        assert mb.status_code == 200
        assert any(b["id"] == booking_id for b in mb.json()["bookings"])

        # Get booking detail
        bd = api_client.get(f"{BASE_URL}/api/bookings/{booking_id}", headers=auth_headers)
        assert bd.status_code == 200
        assert bd.json()["booking"]["token_number"] == token

        # Queue status
        qs = api_client.get(f"{BASE_URL}/api/queue/status",
                            params={"booking_id": booking_id}, headers=auth_headers)
        assert qs.status_code == 200
        qd = qs.json()
        assert qd["has_active_booking"] is True
        assert qd["your_token"] == token
        assert qd["current_token"].startswith(centre["code_prefix"])
        assert isinstance(qd["farmers_ahead"], int)
        assert isinstance(qd["queue_position"], int)

        # Notification for booking confirmed
        nn = api_client.get(f"{BASE_URL}/api/notifications", headers=auth_headers).json()
        assert any(x["type"] == "BOOKING_CONFIRMED" and x.get("booking_id") == booking_id
                   for x in nn["notifications"])

        # Cancel booking
        c = api_client.put(f"{BASE_URL}/api/bookings/{booking_id}/cancel", headers=auth_headers)
        assert c.status_code == 200
        assert c.json()["booking"]["status"] == "CANCELLED"

        # Cancellation notification
        nn2 = api_client.get(f"{BASE_URL}/api/notifications", headers=auth_headers).json()
        assert any(x["type"] == "BOOKING_CANCELLED" and x.get("booking_id") == booking_id
                   for x in nn2["notifications"])


# ---------------- Notifications ----------------
class TestNotifications:
    def test_list_and_mark_read(self, api_client, auth_headers):
        r = api_client.get(f"{BASE_URL}/api/notifications", headers=auth_headers)
        assert r.status_code == 200
        d = r.json()
        assert "unread_count" in d
        assert isinstance(d["notifications"], list)
        unread = [n for n in d["notifications"] if not n.get("read", False)]
        if unread:
            nid = unread[0]["id"]
            before = d["unread_count"]
            mr = api_client.put(f"{BASE_URL}/api/notifications/{nid}/read", headers=auth_headers)
            assert mr.status_code == 200
            r2 = api_client.get(f"{BASE_URL}/api/notifications", headers=auth_headers).json()
            assert r2["unread_count"] == before - 1

    def test_mark_all_read(self, api_client, auth_headers):
        r = api_client.put(f"{BASE_URL}/api/notifications/read-all", headers=auth_headers)
        assert r.status_code == 200
        after = api_client.get(f"{BASE_URL}/api/notifications", headers=auth_headers).json()
        assert after["unread_count"] == 0


# ---------------- Voice Assistant ----------------
class TestVoiceAssistant:
    def _q(self, api_client, auth_headers, query, lang="en"):
        return api_client.post(f"{BASE_URL}/api/voice/assistant",
                               headers=auth_headers,
                               json={"query": query, "language": lang})

    def test_token_query_en(self, api_client, auth_headers):
        # ensure at least one active booking exists
        centres = api_client.get(f"{BASE_URL}/api/centres").json()["centres"]
        commodities = api_client.get(f"{BASE_URL}/api/commodities").json()["commodities"]
        slots = api_client.get(f"{BASE_URL}/api/slots", params={"centre_id": centres[0]["id"]}).json()["slots"]
        avail = next(s for s in slots if s["status"] == "AVAILABLE")
        api_client.post(f"{BASE_URL}/api/bookings/create-atomic", headers=auth_headers, json={
            "centre_id": centres[0]["id"], "slot_id": avail["id"],
            "commodity_id": commodities[0]["id"], "commodity_name": commodities[0]["name"],
            "quantity": 10, "quantity_unit": "kg"
        })
        r = self._q(api_client, auth_headers, "What is my token?")
        assert r.status_code == 200
        d = r.json()
        assert d["success"] is True
        # response text should contain the code prefix from centre
        assert "-" in d["response"]

    def test_arrival_time_query(self, api_client, auth_headers):
        r = self._q(api_client, auth_headers, "When should I arrive?")
        assert r.status_code == 200
        assert r.json()["success"] is True

    def test_queue_query(self, api_client, auth_headers):
        r = self._q(api_client, auth_headers, "How many farmers are ahead of me?")
        assert r.status_code == 200
        assert "ahead" in r.json()["response"].lower() or "farmers" in r.json()["response"].lower()

    def test_show_bookings(self, api_client, auth_headers):
        r = self._q(api_client, auth_headers, "Show my bookings")
        assert r.status_code == 200
        assert r.json()["data"] is not None

    def test_tamil_response(self, api_client, auth_headers):
        r = self._q(api_client, auth_headers, "What is my token?", lang="ta")
        assert r.status_code == 200
        txt = r.json()["response"]
        # tamil unicode range
        assert any('\u0b80' <= ch <= '\u0bff' for ch in txt), f"Expected Tamil chars in: {txt}"

    def test_hindi_response(self, api_client, auth_headers):
        r = self._q(api_client, auth_headers, "What is my token?", lang="hi")
        assert r.status_code == 200
        txt = r.json()["response"]
        assert any('\u0900' <= ch <= '\u097f' for ch in txt), f"Expected Hindi chars in: {txt}"

    def test_default_help(self, api_client, auth_headers):
        r = self._q(api_client, auth_headers, "hello there")
        assert r.status_code == 200
        assert "Hello" in r.json()["response"]

    def test_voice_requires_auth(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/voice/assistant",
                            json={"query": "hello", "language": "en"})
        assert r.status_code == 401


# ---------------- Profile update ----------------
class TestProfile:
    def test_update_and_persist(self, api_client, auth_headers):
        new_lang = "ta"
        r = api_client.put(f"{BASE_URL}/api/farmer/profile",
                           headers=auth_headers,
                           json={"preferred_language": new_lang, "village": "TEST_VILLAGE"})
        assert r.status_code == 200
        assert r.json()["farmer"]["preferred_language"] == new_lang
        assert r.json()["farmer"]["village"] == "TEST_VILLAGE"
        # verify persistence
        me = api_client.get(f"{BASE_URL}/api/auth/me", headers=auth_headers).json()
        assert me["user"]["preferred_language"] == new_lang


# ---------------- Settings & Helpline ----------------
class TestSettings:
    def test_settings(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/settings")
        assert r.status_code == 200
        assert r.json()["settings"]["helpline_number"]

    def test_helpline(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/helpline")
        assert r.status_code == 200
        assert r.json()["helpline_number"]
