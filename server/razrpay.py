import os
import json
import hmac
import hashlib
from datetime import datetime, timezone
from typing import Literal
from pydantic import BaseModel

import razorpay
from fastapi import APIRouter, HTTPException, Request

from db import users_collection

router = APIRouter()

razorpay_client = razorpay.Client(
    auth=(os.getenv("RAZORPAY_KEY_ID"), os.getenv("RAZORPAY_KEY_SECRET"))
)

RAZORPAY_WEBHOOK_SECRET = os.getenv("RAZORPAY_WEBHOOK_SECRET")

# Replace with your 2 real Razorpay plan IDs (or set in env)
PLAN_299_ID = os.getenv("RAZORPAY_PLAN_299_ID", "plan_REPLACE_ME_299")
PLAN_499_ID = os.getenv("RAZORPAY_PLAN_499_ID", "plan_REPLACE_ME_499")

PRICE_TO_PLAN_ID: dict[int, str] = {
    299: PLAN_299_ID,
    499: PLAN_499_ID,
}

PLANS: dict[str, dict[str, int | str]] = {
    PLAN_299_ID: {"plan": "Plus 299", "price": 299, "credits": 1900},
    PLAN_499_ID: {"plan": "Pro 499", "price": 499, "credits": 3100},
}


def _get(user, key):
    return user.get(key) if isinstance(user, dict) else getattr(user, key, None)


class CreateSubReq(BaseModel):
    email: str
    name: str | None = None
    plan: Literal[299, 499] = 299
    characterId: str | None = None


@router.post("/api/subscription/create-razorpay")
async def create_razorpay_subscription(req: CreateSubReq):
    plan_id = PRICE_TO_PLAN_ID.get(req.plan)
    if not plan_id or plan_id.startswith("plan_REPLACE_ME"):
        raise HTTPException(status_code=500, detail="Plan ID not configured")

    user = users_collection.find_one({"email": req.email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    try:
        notes = {
            "email": req.email,
            "plan_tier": str(req.plan),
        }
        if req.characterId:
            notes["character_id"] = req.characterId

        subscription = razorpay_client.subscription.create({
            "plan_id": plan_id,
            "customer_notify": 1,
            "total_count": 12,
            "notes": notes,
        })

        return {
            "success": True,
            "subscriptionId": subscription["id"],
            "keyId": os.getenv("RAZORPAY_KEY_ID"),
            "userEmail": req.email,
            "userName": req.name or _get(user, "name"),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/api/webhooks/razorpay")
async def razorpay_webhook(request: Request):
    body_bytes = await request.body()
    received_signature = request.headers.get("x-razorpay-signature")

    if not RAZORPAY_WEBHOOK_SECRET or not received_signature:
        raise HTTPException(status_code=400, detail="Missing signature or secret")

    expected_signature = hmac.new(
        RAZORPAY_WEBHOOK_SECRET.encode(), body_bytes, hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(expected_signature, received_signature):
        raise HTTPException(status_code=400, detail="Invalid signature")

    payload = json.loads(body_bytes)
    event = payload.get("event")

    sub = payload.get("payload", {}).get("subscription", {}).get("entity")
    if not sub:
        return {"status": "info", "message": f"Event '{event}' ignored."}

    subscription_id = sub.get("id")
    plan_id = sub.get("plan_id")
    notes = sub.get("notes") or {}
    email = notes.get("email")

    query = {"email": email} if email else {"razorpay_subscription_id": subscription_id}
    user = users_collection.find_one(query)
    if not user:
        return {"status": "error", "message": "User not found."}

    now = datetime.now(timezone.utc)

    if event in ("subscription.activated", "subscription.charged"):
        plan = PLANS.get(plan_id)
        if not plan:
            return {"status": "error", "message": f"Unknown plan id: {plan_id}"}

        update = {
            "subscription_status": "active",
            "razorpay_subscription_id": subscription_id,
            "razorpay_plan_id": plan_id,
            "credits": plan["credits"],
            "plan": plan["plan"],
            "active": True,
        }
        if notes.get("character_id"):
            update["subscribed_character_id"] = notes["character_id"]
        if event == "subscription.activated":
            update["subscription_started_at"] = now

        users_collection.update_one({"_id": user["_id"]}, {"$set": update})
        return {"status": "success", "message": "Subscription active, credits granted."}

    elif event == "subscription.cancelled":
        users_collection.update_one(
            {"_id": user["_id"]},
            {
                "$set": {
                    "subscription_status": "cancelled",
                    "subscription_cancelled_at": now,
                    "credits": 0,
                    "plan": "Free",
                    "active": False,
                },
                "$unset": {"razorpay_plan_id": ""},
            },
        )
        return {"status": "success", "message": "Subscription cancelled."}

    elif event in ("subscription.halted", "subscription.completed"):
        users_collection.update_one(
            {"_id": user["_id"]},
            {
                "$set": {
                    "subscription_status": "expired",
                    "subscription_expired_at": now,
                    "credits": 0,
                    "plan": "Free",
                    "active": False,
                },
                "$unset": {"razorpay_plan_id": ""},
            },  
        )
        return {"status": "success", "message": "Subscription expired."}

    return {"status": "info", "message": f"Event '{event}' received but not handled."}