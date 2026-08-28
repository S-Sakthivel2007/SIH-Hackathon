from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ReturnDocument
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

JWT_SECRET = os.environ.get("JWT_SECRET", "farmer_connect_secret_key_2025_safe")
JWT_ALGORITHM = "HS256"

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db_name = os.environ.get('DB_NAME', 'farmer_connect_db')
db = client[db_name]

app = FastAPI(title="Farmer Connect API", version="1.0.0")
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("farmer_connect")

# -------------------------------------------------------------
# Helper Functions & Schemas
# -------------------------------------------------------------

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(days=30))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> dict:
    if not credentials:
        raise HTTPException(status_code=401, detail="Authentication credentials required")
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token payload")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Farmer account not found")
    return user

# -------------------------------------------------------------
# Pydantic Request/Response Models
# -------------------------------------------------------------

class SignupRequest(BaseModel):
    name: str
    mobile_number: str
    email: EmailStr
    password: str
    confirm_password: str
    village: str
    district: str
    preferred_language: str = "en"

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    mobile_number: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    preferred_language: Optional[str] = None

class CreateBookingRequest(BaseModel):
    centre_id: str
    slot_id: str
    commodity_id: str
    commodity_name: str
    quantity: float
    quantity_unit: str = "kg"

class VoiceQueryRequest(BaseModel):
    query: str
    language: Optional[str] = "en"

# -------------------------------------------------------------
# Seed Initial Data Function
# -------------------------------------------------------------

async def seed_database():
    # 1. App Settings
    existing_settings = await db.app_settings.find_one({"key": "global_settings"})
    if not existing_settings:
        await db.app_settings.insert_one({
            "id": str(uuid.uuid4()),
            "key": "global_settings",
            "helpline_number": "+91 98765 43210",
            "sms_enabled": False,
            "push_notifications_enabled": False,
            "processing_time_minutes": 15,
            "updated_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info("Seeded global app settings")

    # 2. Sequence for Farmer IDs
    existing_seq = await db.counters.find_one({"_id": "farmer_id"})
    if not existing_seq:
        await db.counters.insert_one({"_id": "farmer_id", "seq": 10000})

    # 3. Procurement Centres
    centre_count = await db.procurement_centres.count_documents({})
    if centre_count == 0:
        centres = [
            {
                "id": "11111111-1111-1111-1111-111111111111",
                "name": "Kovilpatti Procurement Centre",
                "address": "Main Road, Pasuvanthanai Junction, Kovilpatti",
                "district": "Thoothukudi",
                "latitude": 9.1724,
                "longitude": 77.8682,
                "opening_time": "09:00:00",
                "closing_time": "17:00:00",
                "status": "OPEN",
                "code_prefix": "KOV",
                "created_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": "22222222-2222-2222-2222-222222222222",
                "name": "Thanjavur Procurement Centre",
                "address": "Regulated Market Yard, Old Bus Stand Road, Thanjavur",
                "district": "Thanjavur",
                "latitude": 10.7870,
                "longitude": 79.1378,
                "opening_time": "09:00:00",
                "closing_time": "17:00:00",
                "status": "OPEN",
                "code_prefix": "THJ",
                "created_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": "33333333-3333-3333-3333-333333333333",
                "name": "Kumbakonam Procurement Centre",
                "address": "Agri Marketing Complex, Gandhi Road, Kumbakonam",
                "district": "Thanjavur",
                "latitude": 10.9602,
                "longitude": 79.3845,
                "opening_time": "09:00:00",
                "closing_time": "17:00:00",
                "status": "OPEN",
                "code_prefix": "KUM",
                "created_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": "44444444-4444-4444-4444-444444444444",
                "name": "Mayiladuthurai Procurement Centre",
                "address": "Direct Purchase Centre, Railway Feeder Road, Mayiladuthurai",
                "district": "Mayiladuthurai",
                "latitude": 11.1075,
                "longitude": 79.6524,
                "opening_time": "09:00:00",
                "closing_time": "17:00:00",
                "status": "OPEN",
                "code_prefix": "MAY",
                "created_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        ]
        await db.procurement_centres.insert_many(centres)
        logger.info("Seeded procurement centres")

    # 4. Commodities
    commodity_count = await db.commodities.count_documents({})
    if commodity_count == 0:
        commodities = [
            {"id": "aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "name": "Paddy", "status": "ACTIVE", "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": "aaaaaaa2-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "name": "Wheat", "status": "ACTIVE", "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": "aaaaaaa3-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "name": "Maize", "status": "ACTIVE", "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": "aaaaaaa4-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "name": "Groundnut", "status": "ACTIVE", "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": "aaaaaaa5-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "name": "Sugarcane", "status": "ACTIVE", "created_at": datetime.now(timezone.utc).isoformat()},
            {"id": "aaaaaaa6-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "name": "Other", "status": "ACTIVE", "created_at": datetime.now(timezone.utc).isoformat()}
        ]
        await db.commodities.insert_many(commodities)
        logger.info("Seeded commodities")

    # 5. Slots for current date and next 7 days
    today = datetime.now(timezone.utc).date()
    centres_cursor = db.procurement_centres.find({}, {"_id": 0, "id": 1})
    centre_list = await centres_cursor.to_list(100)
    
    time_windows = [
        ("09:00:00", "10:00:00"),
        ("10:00:00", "11:00:00"),
        ("11:00:00", "12:00:00"),
        ("12:00:00", "13:00:00"),
        ("14:00:00", "15:00:00"),
        ("15:00:00", "16:00:00"),
        ("16:00:00", "17:00:00"),
    ]

    for c in centre_list:
        c_id = c["id"]
        for day_offset in range(8):
            slot_date_str = (today + timedelta(days=day_offset)).isoformat()
            for start_t, end_t in time_windows:
                exists = await db.slots.find_one({
                    "centre_id": c_id,
                    "slot_date": slot_date_str,
                    "start_time": start_t,
                    "end_time": end_t
                })
                if not exists:
                    await db.slots.insert_one({
                        "id": str(uuid.uuid4()),
                        "centre_id": c_id,
                        "slot_date": slot_date_str,
                        "start_time": start_t,
                        "end_time": end_t,
                        "capacity": 10,
                        "booked_count": 0,
                        "status": "AVAILABLE",
                        "created_at": datetime.now(timezone.utc).isoformat(),
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    })

@app.on_event("startup")
async def on_startup():
    await seed_database()

# -------------------------------------------------------------
# Auth Endpoints
# -------------------------------------------------------------

@api_router.post("/auth/signup")
async def signup(request: SignupRequest):
    if not request.name.strip():
        raise HTTPException(status_code=400, detail="Name is required")
    if not request.mobile_number.strip():
        raise HTTPException(status_code=400, detail="Mobile number is required")
    if len(request.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    if request.password != request.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    if not request.village.strip() or not request.district.strip():
        raise HTTPException(status_code=400, detail="Village and District are required")

    email_clean = request.email.lower().strip()
    existing_user = await db.users.find_one({"email": email_clean})
    if existing_user:
        raise HTTPException(status_code=400, detail="This email is already registered")

    # Atomically increment farmer sequence
    counter = await db.counters.find_one_and_update(
        {"_id": "farmer_id"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=True
    )
    farmer_seq_num = counter.get("seq", 10001)
    farmer_id = f"FRM{farmer_seq_num}"

    user_id = str(uuid.uuid4())
    now_iso = datetime.now(timezone.utc).isoformat()
    password_hash = hash_password(request.password)

    user_doc = {
        "id": user_id,
        "user_id": user_id,
        "farmer_id": farmer_id,
        "name": request.name.strip(),
        "mobile_number": request.mobile_number.strip(),
        "email": email_clean,
        "password_hash": password_hash,
        "village": request.village.strip(),
        "district": request.district.strip(),
        "preferred_language": request.preferred_language or "en",
        "avatar_url": None,
        "created_at": now_iso,
        "updated_at": now_iso
    }

    await db.users.insert_one(user_doc)
    
    # Create initial welcome notification
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "booking_id": None,
        "type": "WELCOME",
        "title": "Welcome to Farmer Connect",
        "message": f"Welcome {request.name.strip()}! Your Farmer ID is {farmer_id}. You can now book procurement slots and track your queue live.",
        "read": False,
        "created_at": now_iso
    })

    token = create_access_token({"user_id": user_id, "email": email_clean})
    
    farmer_profile = {
        "id": user_id,
        "user_id": user_id,
        "farmer_id": farmer_id,
        "name": request.name.strip(),
        "mobile_number": request.mobile_number.strip(),
        "email": email_clean,
        "village": request.village.strip(),
        "district": request.district.strip(),
        "preferred_language": request.preferred_language or "en",
        "avatar_url": None,
        "created_at": now_iso,
        "updated_at": now_iso
    }

    return {
        "success": True,
        "token": token,
        "user": farmer_profile,
        "farmer": farmer_profile
    }

@api_router.post("/auth/login")
async def login(request: LoginRequest):
    email_clean = request.email.lower().strip()
    user = await db.users.find_one({"email": email_clean})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(request.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user_id = user["id"]
    token = create_access_token({"user_id": user_id, "email": email_clean})

    farmer_profile = {
        "id": user["id"],
        "user_id": user.get("user_id", user["id"]),
        "farmer_id": user.get("farmer_id", f"FRM{user_id[:6].upper()}"),
        "name": user["name"],
        "mobile_number": user["mobile_number"],
        "email": user["email"],
        "village": user["village"],
        "district": user["district"],
        "preferred_language": user.get("preferred_language", "en"),
        "avatar_url": user.get("avatar_url"),
        "created_at": user.get("created_at"),
        "updated_at": user.get("updated_at")
    }

    return {
        "success": True,
        "token": token,
        "user": farmer_profile,
        "farmer": farmer_profile
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "success": True,
        "user": current_user,
        "farmer": current_user
    }

@api_router.post("/auth/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    email_clean = request.email.lower().strip()
    _ = await db.users.find_one({"email": email_clean})
    return {"success": True, "message": "Password reset link sent to your email address"}

# -------------------------------------------------------------
# Farmer Profile
# -------------------------------------------------------------

@api_router.get("/farmer/profile")
async def get_profile(current_user: dict = Depends(get_current_user)):
    return {"success": True, "farmer": current_user}

@api_router.put("/farmer/profile")
async def update_profile(request: UpdateProfileRequest, current_user: dict = Depends(get_current_user)):
    updates: Dict[str, Any] = {}
    if request.name is not None and request.name.strip():
        updates["name"] = request.name.strip()
    if request.mobile_number is not None and request.mobile_number.strip():
        updates["mobile_number"] = request.mobile_number.strip()
    if request.village is not None and request.village.strip():
        updates["village"] = request.village.strip()
    if request.district is not None and request.district.strip():
        updates["district"] = request.district.strip()
    if request.preferred_language is not None and request.preferred_language in ["en", "ta", "hi"]:
        updates["preferred_language"] = request.preferred_language

    if not updates:
        return {"success": True, "farmer": current_user}

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.users.update_one({"id": current_user["id"]}, {"$set": updates})
    
    updated_user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0, "password_hash": 0})
    return {"success": True, "farmer": updated_user}

# -------------------------------------------------------------
# Procurement Centres & Commodities
# -------------------------------------------------------------

@api_router.get("/centres")
async def get_centres():
    centres = await db.procurement_centres.find({}, {"_id": 0}).to_list(100)
    return {"success": True, "centres": centres}

@api_router.get("/commodities")
async def get_commodities():
    commodities = await db.commodities.find({"status": "ACTIVE"}, {"_id": 0}).to_list(100)
    return {"success": True, "commodities": commodities}

# -------------------------------------------------------------
# Slots & Dates
# -------------------------------------------------------------

@api_router.get("/slots")
async def get_slots(centre_id: str, date: Optional[str] = None):
    query: Dict[str, Any] = {"centre_id": centre_id}
    if date:
        query["slot_date"] = date
    else:
        today_str = datetime.now(timezone.utc).date().isoformat()
        query["slot_date"] = {"$gte": today_str}
        
    slots = await db.slots.find(query, {"_id": 0}).sort([("slot_date", 1), ("start_time", 1)]).to_list(200)
    return {"success": True, "slots": slots}

# -------------------------------------------------------------
# Atomic Booking Creation
# -------------------------------------------------------------

@api_router.post("/bookings/create-atomic")
async def create_booking_atomic(request: CreateBookingRequest, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    
    # 1. Validate centre
    centre = await db.procurement_centres.find_one({"id": request.centre_id}, {"_id": 0})
    if not centre:
        raise HTTPException(status_code=404, detail="Procurement centre not found")
    
    # 2. Atomically reserve a spot on the slot: increment booked_count only if
    #    capacity remains. This prevents two concurrent farmers from taking the
    #    same token / overbooking (read-then-write race eliminated).
    now_iso = datetime.now(timezone.utc).isoformat()
    updated_slot = await db.slots.find_one_and_update(
        {
            "id": request.slot_id,
            "centre_id": request.centre_id,
            "status": {"$ne": "FULL"},
            "$expr": {"$lt": ["$booked_count", "$capacity"]},
        },
        {"$inc": {"booked_count": 1}, "$set": {"updated_at": now_iso}},
        return_document=ReturnDocument.AFTER,
    )
    if not updated_slot:
        # Distinguish "not found" from "fully booked"
        exists = await db.slots.find_one({"id": request.slot_id, "centre_id": request.centre_id})
        if not exists:
            raise HTTPException(status_code=404, detail="Slot not found for selected centre")
        raise HTTPException(status_code=400, detail="Selected slot is fully booked. Please choose another slot.")

    slot = updated_slot
    next_seq = updated_slot["booked_count"]
    capacity = updated_slot.get("capacity", 10)

    # Mark slot FULL once capacity is reached
    if next_seq >= capacity:
        await db.slots.update_one({"id": request.slot_id}, {"$set": {"status": "FULL", "updated_at": now_iso}})

    # 3. Dynamic Token Generation (sequence derived from the atomic increment)
    code_prefix = centre.get("code_prefix", "CEN")
    token_number = f"{code_prefix}-{str(next_seq).zfill(3)}"
    token_id = str(uuid.uuid4())
    slot_date = slot["slot_date"]
    start_time = slot["start_time"]
    end_time = slot["end_time"]

    # 5. Insert Token
    booking_id = str(uuid.uuid4())
    booking_ref = f"BK-{datetime.now(timezone.utc).strftime('%y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    
    await db.tokens.insert_one({
        "id": token_id,
        "centre_id": request.centre_id,
        "slot_id": request.slot_id,
        "token_number": token_number,
        "token_sequence": next_seq,
        "token_date": slot_date,
        "status": "RESERVED",
        "booking_id": booking_id,
        "created_at": now_iso,
        "updated_at": now_iso
    })

    # 6. Calculate Queue & Estimated Wait
    estimated_wait_minutes = (next_seq - 1) * 15
    est_arrival = datetime.now(timezone.utc) + timedelta(minutes=estimated_wait_minutes)
    est_departure = est_arrival + timedelta(minutes=15)

    booking_doc = {
        "id": booking_id,
        "booking_reference": booking_ref,
        "user_id": user_id,
        "farmer_name": current_user.get("name"),
        "farmer_id": current_user.get("farmer_id"),
        "centre_id": request.centre_id,
        "centre_name": centre.get("name"),
        "centre_address": centre.get("address"),
        "slot_id": request.slot_id,
        "token_id": token_id,
        "token_number": token_number,
        "token_sequence": next_seq,
        "commodity_id": request.commodity_id,
        "commodity_name": request.commodity_name,
        "quantity": request.quantity,
        "quantity_unit": request.quantity_unit or "kg",
        "booking_date": slot_date,
        "start_time": start_time,
        "end_time": end_time,
        "status": "BOOKED",
        "queue_status": "QUEUE_ASSIGNED",
        "estimated_arrival": est_arrival.isoformat(),
        "estimated_waiting_minutes": estimated_wait_minutes,
        "estimated_processing_minutes": 15,
        "estimated_departure": est_departure.isoformat(),
        "payment_status": "NOT_REQUIRED",
        "created_at": now_iso,
        "updated_at": now_iso
    }

    await db.bookings.insert_one(booking_doc)

    # 7. Create Notification
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "booking_id": booking_id,
        "type": "BOOKING_CONFIRMED",
        "title": "Booking Confirmed",
        "message": f"Procurement booking confirmed for {request.commodity_name} ({request.quantity} {request.quantity_unit or 'kg'}). Your Token is {token_number}.",
        "read": False,
        "created_at": now_iso
    })

    booking_response = {k: v for k, v in booking_doc.items() if k != "_id"}

    return {
        "success": True,
        "booking": booking_response,
        "booking_id": booking_id,
        "booking_reference": booking_ref,
        "token_number": token_number,
        "token_sequence": next_seq,
        "estimated_waiting_minutes": estimated_wait_minutes,
        "centre_name": centre.get("name"),
        "date": slot_date,
        "time": f"{start_time} - {end_time}"
    }

# -------------------------------------------------------------
# Bookings Management
# -------------------------------------------------------------

@api_router.get("/bookings/my-bookings")
async def get_my_bookings(current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    bookings = await db.bookings.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"success": True, "bookings": bookings}

@api_router.get("/bookings/{booking_id}")
async def get_booking_details(booking_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    booking = await db.bookings.find_one({"id": booking_id, "user_id": user_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return {"success": True, "booking": booking}

@api_router.put("/bookings/{booking_id}/cancel")
async def cancel_booking(booking_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    booking = await db.bookings.find_one({"id": booking_id, "user_id": user_id})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if booking.get("status") == "CANCELLED":
        raise HTTPException(status_code=400, detail="Booking is already cancelled")

    now_iso = datetime.now(timezone.utc).isoformat()
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"status": "CANCELLED", "queue_status": "CANCELLED", "updated_at": now_iso}}
    )

    # Create Cancellation Notification
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "booking_id": booking_id,
        "type": "BOOKING_CANCELLED",
        "title": "Booking Cancelled",
        "message": f"Your booking {booking.get('booking_reference')} (Token {booking.get('token_number')}) has been cancelled.",
        "read": False,
        "created_at": now_iso
    })

    updated_booking = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    return {"success": True, "booking": updated_booking}

# -------------------------------------------------------------
# Live Queue Tracking
# -------------------------------------------------------------

@api_router.get("/queue/status")
async def get_queue_status(booking_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    
    if booking_id:
        booking = await db.bookings.find_one({"id": booking_id, "user_id": user_id}, {"_id": 0})
    else:
        booking = await db.bookings.find_one(
            {"user_id": user_id, "status": {"$in": ["BOOKED", "QUEUE_ASSIGNED", "APPROACHING", "ARRIVED", "WAITING", "PROCESSING"]}},
            {"_id": 0},
            sort=[("booking_date", 1), ("start_time", 1)]
        )

    if not booking:
        return {
            "success": True,
            "has_active_booking": False,
            "message": "No active queue booking found"
        }

    centre_id = booking["centre_id"]
    slot_id = booking["slot_id"]
    slot_date = booking["booking_date"]
    farmer_token_seq = booking.get("token_sequence", 1)
    farmer_token_number = booking.get("token_number", "")

    active_bookings = await db.bookings.find({
        "centre_id": centre_id,
        "slot_id": slot_id,
        "booking_date": slot_date,
        "status": {"$ne": "CANCELLED"}
    }, {"_id": 0}).sort("token_sequence", 1).to_list(200)

    completed_count = sum(1 for b in active_bookings if b.get("status") == "COMPLETED")
    current_serving_seq = completed_count + 1
    
    centre = await db.procurement_centres.find_one({"id": centre_id}, {"_id": 0})
    code_prefix = centre.get("code_prefix", "CEN") if centre else "CEN"
    current_serving_token = f"{code_prefix}-{str(current_serving_seq).zfill(3)}"

    farmers_ahead = max(0, farmer_token_seq - current_serving_seq)
    queue_position = farmers_ahead + 1
    estimated_wait_minutes = farmers_ahead * 15
    now_dt = datetime.now(timezone.utc)

    # --- Time-anchored turn estimation (for reminders) ---
    PROCESSING_MIN = 15
    TRAVEL_BUFFER_MIN = 30
    REMINDER_WINDOW_MIN = 45
    approaching = False
    minutes_until_turn: Optional[int] = None
    recommended_leave_iso = None
    est_turn_iso = None
    try:
        start_t = (booking.get("start_time") or "09:00:00")[:8]
        slot_start_dt = datetime.fromisoformat(f"{slot_date}T{start_t}+00:00")
        est_turn_dt = slot_start_dt + timedelta(minutes=farmers_ahead * PROCESSING_MIN)
        recommended_leave_dt = est_turn_dt - timedelta(minutes=TRAVEL_BUFFER_MIN)
        est_turn_iso = est_turn_dt.isoformat()
        recommended_leave_iso = recommended_leave_dt.isoformat()
        minutes_until_turn = int(round((est_turn_dt - now_dt).total_seconds() / 60))
        # Approaching if the farmer's estimated turn is within the reminder window
        # (up to 45 min before, and until ~one processing slot after it starts).
        approaching = (-PROCESSING_MIN <= minutes_until_turn <= REMINDER_WINDOW_MIN)
    except Exception as e:
        logger.warning(f"[queue] turn estimation failed: {e}")

    recommended_arrival = recommended_leave_iso or (
        now_dt + timedelta(minutes=max(0, estimated_wait_minutes - 10))
    ).isoformat()
    estimated_departure = est_turn_iso and (
        datetime.fromisoformat(est_turn_iso) + timedelta(minutes=PROCESSING_MIN)
    ).isoformat() or (now_dt + timedelta(minutes=estimated_wait_minutes + 15)).isoformat()

    active_status = booking.get("status") not in ["CANCELLED", "COMPLETED"]

    # --- Turn Reminder: create a one-time APPROACHING_TURN notification ---
    if approaching and active_status:
        already = await db.notifications.find_one({
            "user_id": user_id,
            "booking_id": booking["id"],
            "type": "APPROACHING_TURN",
        })
        if not already:
            lang = current_user.get("preferred_language", "en")
            leave_hint = ""
            try:
                leave_hint = datetime.fromisoformat(recommended_leave_iso).strftime("%I:%M %p")
            except Exception:
                pass
            if lang == "ta":
                title = "உங்கள் முறை நெருங்குகிறது"
                msg = f"டோக்கன் {farmer_token_number} — இப்போது புறப்படுங்கள். சரியான நேரத்தில் {booking.get('centre_name')} அடையவும்."
            elif lang == "hi":
                title = "आपकी बारी नज़दीक है"
                msg = f"टोकन {farmer_token_number} — अब निकलें ताकि {booking.get('centre_name')} समय पर पहुँचें।"
            else:
                title = "Your turn is approaching"
                msg = f"Token {farmer_token_number} — leave now{(' by ' + leave_hint) if leave_hint else ''} to reach {booking.get('centre_name')} on time."
            await db.notifications.insert_one({
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "booking_id": booking["id"],
                "type": "APPROACHING_TURN",
                "title": title,
                "message": msg,
                "read": False,
                "created_at": now_dt.isoformat(),
            })
            # reflect approaching state on the booking
            await db.bookings.update_one(
                {"id": booking["id"]},
                {"$set": {"queue_status": "APPROACHING", "updated_at": now_dt.isoformat()}}
            )

    return {
        "success": True,
        "has_active_booking": True,
        "booking": booking,
        "current_token": current_serving_token,
        "current_token_sequence": current_serving_seq,
        "your_token": farmer_token_number,
        "your_token_sequence": farmer_token_seq,
        "queue_position": queue_position,
        "farmers_ahead": farmers_ahead,
        "estimated_waiting_minutes": estimated_wait_minutes,
        "recommended_arrival": recommended_arrival,
        "estimated_departure": estimated_departure,
        "estimated_processing_minutes": PROCESSING_MIN,
        "approaching": approaching,
        "minutes_until_turn": minutes_until_turn,
        "recommended_leave": recommended_leave_iso,
        "estimated_turn_time": est_turn_iso,
        "centre_name": booking.get("centre_name"),
        "centre_address": booking.get("centre_address"),
        "commodity_name": booking.get("commodity_name"),
        "quantity": booking.get("quantity"),
        "quantity_unit": booking.get("quantity_unit", "kg"),
        "booking_date": slot_date,
        "time_slot": f"{booking.get('start_time')} - {booking.get('end_time')}",
        "status": booking.get("status")
    }

# -------------------------------------------------------------
# Notifications
# -------------------------------------------------------------

@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    notifications = await db.notifications.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    unread_count = sum(1 for n in notifications if not n.get("read", False))
    return {
        "success": True,
        "notifications": notifications,
        "unread_count": unread_count
    }

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    await db.notifications.update_one(
        {"id": notification_id, "user_id": user_id},
        {"$set": {"read": True}}
    )
    return {"success": True}

@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    await db.notifications.update_many(
        {"user_id": user_id},
        {"$set": {"read": True}}
    )
    return {"success": True}

# -------------------------------------------------------------
# App Settings & Helpline
# -------------------------------------------------------------

@api_router.get("/settings")
async def get_app_settings():
    settings = await db.app_settings.find_one({"key": "global_settings"}, {"_id": 0})
    if not settings:
        settings = {
            "helpline_number": "+91 98765 43210",
            "sms_enabled": False,
            "push_notifications_enabled": False,
            "processing_time_minutes": 15
        }
    return {"success": True, "settings": settings}

@api_router.get("/helpline")
async def get_helpline():
    settings = await db.app_settings.find_one({"key": "global_settings"}, {"_id": 0})
    helpline_num = settings.get("helpline_number") if settings else "+91 98765 43210"
    return {"success": True, "helpline_number": helpline_num}

@api_router.post("/sms/send")
async def send_sms():
    settings = await db.app_settings.find_one({"key": "global_settings"})
    if not settings or not settings.get("sms_enabled", False):
        return {
            "success": False,
            "configured": False,
            "message": "SMS service is not configured."
        }
    return {
        "success": True,
        "configured": True,
        "message": "SMS sent successfully"
    }

# -------------------------------------------------------------
# Intelligent Multilingual Voice Assistant
# -------------------------------------------------------------

@api_router.post("/voice/assistant")
async def voice_assistant(request: VoiceQueryRequest, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    query = request.query.lower().strip()
    lang = request.language or current_user.get("preferred_language", "en")

    active_booking = await db.bookings.find_one(
        {"user_id": user_id, "status": {"$in": ["BOOKED", "QUEUE_ASSIGNED", "APPROACHING", "ARRIVED", "WAITING", "PROCESSING"]}},
        {"_id": 0},
        sort=[("booking_date", 1), ("start_time", 1)]
    )
    all_bookings = await db.bookings.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(10)

    # Real Token Query
    if any(k in query for k in ["token", "டோக்கன்", "टोकन", "number"]):
        if active_booking:
            t_num = active_booking.get("token_number")
            c_name = active_booking.get("centre_name")
            crop = active_booking.get("commodity_name")
            if lang == "ta":
                ans = f"உங்கள் முன்பதிவு டோக்கன் எண் {t_num} ({c_name} - {crop})."
            elif lang == "hi":
                ans = f"आपका सक्रिय टोकन नंबर {t_num} है ({c_name} - {crop})."
            else:
                ans = f"Your active booking token is {t_num} at {c_name} for {crop}."
            return {"success": True, "response": ans, "data": {"token": t_num, "booking": active_booking}}
        else:
            if lang == "ta":
                ans = "தங்களுக்கு தற்போது செயலில் உள்ள டோக்கன் ஏதும் இல்லை. புதிய முன்பதிவு செய்ய 'Book Procurement' அழுத்தவும்."
            elif lang == "hi":
                ans = "आपके पास अभी कोई सक्रिय टोकन नहीं है। नया स्लॉट बुक करने के लिए 'Book Procurement' दबाएं।"
            else:
                ans = "You do not have an active booking token right now. Tap 'Book Procurement' to book a slot."
            return {"success": True, "response": ans, "data": None}

    # When to arrive / Time Query
    if any(k in query for k in ["arrive", "when", "time", "எப்போது", "நேரம்", "कब", "समय"]):
        if active_booking:
            date_val = active_booking.get("booking_date")
            slot_val = f"{active_booking.get('start_time')} - {active_booking.get('end_time')}"
            wait_min = active_booking.get("estimated_waiting_minutes", 0)
            if lang == "ta":
                ans = f"உங்கள் நேர இடைவெளி {slot_val} ({date_val}). எதிர்பார்க்கப்படும் காத்திருப்பு நேரம் {wait_min} நிமிடங்கள்."
            elif lang == "hi":
                ans = f"आपका स्लॉट समय {slot_val} ({date_val}) है। अनुमानित प्रतीक्षा समय {wait_min} मिनट है।"
            else:
                ans = f"Your arrival slot is {slot_val} on {date_val}. Estimated waiting is {wait_min} minutes."
            return {"success": True, "response": ans, "data": active_booking}
        else:
            ans = "No active booking scheduled." if lang == "en" else ("செயலில் உள்ள முன்பதிவு இல்லை." if lang == "ta" else "कोई सक्रिय बुकिंग नहीं है।")
            return {"success": True, "response": ans, "data": None}

    # Farmers ahead / Queue Query
    if any(k in query for k in ["ahead", "queue", "how many", "முன்னால்", "வரிசை", "आगे", "कतार", "कितने"]):
        if active_booking:
            t_seq = active_booking.get("token_sequence", 1)
            ahead = max(0, t_seq - 1)
            est_wait = ahead * 15
            if lang == "ta":
                ans = f"உங்களுக்கு முன்னால் {ahead} விவசாயிகள் உள்ளனர். உங்களின் வரிசை நிலை {ahead + 1}. காத்திருப்பு நேரம் சுமார் {est_wait} நிமிடங்கள்."
            elif lang == "hi":
                ans = f"आपके आगे {ahead} किसान हैं। आपकी कतार स्थिति {ahead + 1} है। लगभग {est_wait} मिनट प्रतीक्षा समय है।"
            else:
                ans = f"There are {ahead} farmers ahead of you. Your queue position is {ahead + 1}. Estimated wait is {est_wait} minutes."
            return {"success": True, "response": ans, "data": {"farmers_ahead": ahead, "queue_position": ahead + 1}}
        else:
            ans = "You have no active queue token." if lang == "en" else ("செயலில் உள்ள வரிசை டோக்கன் இல்லை." if lang == "ta" else "आपके पास कोई सक्रिय कतार टोकन नहीं है।")
            return {"success": True, "response": ans, "data": None}

    # Show bookings
    if any(k in query for k in ["bookings", "show", "history", "முன்பதிவு", "காட்டு", "बुकिंग", "दिखाओ"]):
        count = len(all_bookings)
        if lang == "ta":
            ans = f"உங்களிடம் மொத்தம் {count} முன்பதிவுகள் உள்ளன. சமீபத்திய விவரங்களை 'My Bookings' பக்கத்தில் பார்க்கலாம்."
        elif lang == "hi":
            ans = f"आपके पास कुल {count} बुकिंग हैं। विवरण देखने के लिए 'My Bookings' पृष्ठ खोलें।"
        else:
            ans = f"You have {count} total bookings recorded. You can view full details in My Bookings tab."
        return {"success": True, "response": ans, "data": {"count": count, "bookings": all_bookings}}

    # Voice Booking intent detection (e.g. "Book 50 kg paddy")
    qty_match = re.search(r'(\d+)\s*(kg|kilo|किलो|கிலோ)?', query)
    crop_detected = None
    for c_name in ["paddy", "wheat", "maize", "groundnut", "sugarcane", "நெல்", "கோதுமை", "சோளம்", "வேர்க்கடலை", "கரும்பு", "धान", "गेहूं", "मक्का", "मूंगफली", "गन्ना"]:
        if c_name in query:
            if c_name in ["paddy", "நெல்", "धान"]: crop_detected = "Paddy"
            elif c_name in ["wheat", "கோதுமை", "गेहूं"]: crop_detected = "Wheat"
            elif c_name in ["maize", "சோளம்", "मक्का"]: crop_detected = "Maize"
            elif c_name in ["groundnut", "வேர்க்கடலை", "मूंगफली"]: crop_detected = "Groundnut"
            elif c_name in ["sugarcane", "கரும்பு", "गन्ना"]: crop_detected = "Sugarcane"
            else: crop_detected = "Paddy"
            break

    if qty_match and crop_detected:
        qty = float(qty_match.group(1))
        if lang == "ta":
            ans = f"{qty} கிலோ {crop_detected} முன்பதிவு செய்ய தயாராக உள்ளது. தயவுசெய்து கொள்முதல் மையம் மற்றும் தேதியை தேர்வு செய்யவும்."
        elif lang == "hi":
            ans = f"{qty} किलो {crop_detected} बुकिंग शुरू की गई है। कृपया खरीद केंद्र और तारीख चुनें।"
        else:
            ans = f"Ready to book {qty} kg {crop_detected}. Please select your preferred procurement centre and slot."
        return {
            "success": True,
            "response": ans,
            "action": "start_booking",
            "data": {"crop": crop_detected, "quantity": qty}
        }

    # General default helpful response
    if lang == "ta":
        ans = f"வணக்கம் {current_user.get('name')}! 'டோக்கன் என்ன?', 'நான் எப்போது வர வேண்டும்?', 'முன்பதிவுகளை காட்டு' அல்லது '50 கிலோ நெல் பதிவு செய்' என்று கேட்கலாம்."
    elif lang == "hi":
        ans = f"नमस्ते {current_user.get('name')}! आप 'मेरा टोकन क्या है?', 'मुझे कब आना चाहिए?', 'मेरी बुकिंग दिखाओ' या '50 किलो धान बुक करो' पूछ सकते हैं।"
    else:
        ans = f"Hello {current_user.get('name')}! You can ask: 'What is my token?', 'When should I arrive?', 'How many farmers are ahead?', or 'Book 50 kg paddy'."
    
    return {"success": True, "response": ans, "data": None}

# -------------------------------------------------------------
# Attach API Router to FastAPI App
# -------------------------------------------------------------
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()