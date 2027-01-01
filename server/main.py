from fastapi import FastAPI, Body, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from db import users_collection
from razrpay import router as razrpay_router
from rriz import router as rriz_router
from datetime import datetime
import random
import re
from datetime import datetime, timezone


app = FastAPI()

# Allow CORS for your frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:3000",
    "https://rriz.in",
    "https://www.rriz.in",
], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# add routers
app.include_router(rriz_router)
app.include_router(razrpay_router)

@app.api_route("/health", methods=["GET", "HEAD"])
async def health_check():
    return {"status": "OK"}

# Get user by email
@app.get("/user/{email}")
def get_user(email: str):
    user = users_collection.find_one({"email": email})
    if user:
        user["_id"] = str(user["_id"])
        return user
    raise HTTPException(status_code=404, detail="User not found")

def generate_unique_username(email: str, collection) -> str:
    # Extract the part before the '@'
    base_username = email.split("@")[0].lower()
    # Remove any character that isn't a letter, number, or underscore
    base_username = re.sub(r"[^a-z0-9_]", "", base_username)
    
    username = base_username
    # Loop to ensure the username is unique in the DB
    while collection.find_one({"username": username}):
        # If it exists, append a random 3-digit number and check again
        username = f"{base_username}{random.randint(100, 999)}"
        
    return username

def generate_name_from_email(email: str) -> str:
    # Extract the part before the '@'
    raw_name = email.split("@")[0]
    # Replace common separators with spaces
    clean_name = re.sub(r"[._-]", " ", raw_name)
    # Capitalize words (e.g., "john status" -> "John Status")
    return clean_name.title()


@app.post("/add-user")
def save_referral(email: str = Form(...)):
    user = users_collection.find_one({"email": email})
    if user:
        return {"message": "User already exists"}

    username = generate_unique_username(email, users_collection)
    name = generate_name_from_email(email)

    user_data = {
        "email": email,
        "name": name,
        "username": username,
        "credits": 3,
        "created_at": datetime.now(timezone.utc),  # signup date and time
    }

    users_collection.insert_one(user_data)

    return {
        "message": "User added successfully",
        "data": {"name": name, "username": username},
    }

def to_utc_iso(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()

@app.get("/users-full")
def get_users_full():
    try:
        users = list(users_collection.find({}))

        for user in users:
            created = user.get("created_at") or user["_id"].generation_time
            user["created_at"] = to_utc_iso(created)
            user["_id"] = str(user["_id"])

        return users

    except Exception:
        raise HTTPException(status_code=500, detail="Error fetching user data")