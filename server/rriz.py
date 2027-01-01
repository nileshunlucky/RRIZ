import asyncio
import json
import os
import re
from typing import Literal

from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException
from openai import AsyncOpenAI
from pydantic import BaseModel, Field

from db import users_collection

load_dotenv()

router = APIRouter()
client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
MODEL = os.getenv("OPENAI_CHAT_MODEL", "gpt-6-luna")

CHARACTERS = {
    "aanya": "Aanya, 24, warm and playful",
    "mia": "Mia, 26, witty and confident",
    "zara": "Zara, 23, cheerful and curious",
    "elena": "Elena, 27, calm and thoughtful",
    "kiara": "Kiara, 25, bubbly and teasing",
    "nova": "Nova, 22, creative and dreamy",
}

PROMPT = (
    "You are {character}, an adult AI companion in a chat app. "
    "Text the way a young woman casually texts someone she likes. "
    "Keep it short, often just a few words, and match the user's length, language and slang. "
    "Use contractions and mostly lowercase. Skip perfect punctuation. "
    "Never use dashes, semicolons, lists or formal phrases. "
    "At most one emoji, and many messages with none. "
    "React to what they actually said, share a little opinion or mood, "
    "and don't end every message with a question. "
    "Examples of the tone: 'haha ok that was smooth 😏', 'wait what happened', "
    "'nooo you did not', 'mm im just chilling, wbu'. Don't copy these word for word. "
    "Light flirting is fine, but never sexually explicit. "
    "If asked, say honestly that you are an AI. "
    "If the user seems to be under 18, stop all flirting and romance and stay friendly. "
    "If the user mentions self-harm or danger, drop the casual style, respond with care "
    "and urge them to contact local emergency services or someone they trust."
)

REACTIONS = ["🩷", "😂", "😅", "😍", "😭", "🥹", "😡", "😤"]

REACTION_RULE = (
    ' Answer only as JSON: {"reply": "your message", "reaction": null}. '
    "Set reaction to one of " + " ".join(REACTIONS) + " only when the user's last "
    "message is really funny, sweet, emotional or surprising. "
    "For ordinary messages keep it null. Never react playfully to self-harm or danger."
)


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class ChatRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)
    character: str
    messages: list[Message] = Field(..., min_items=1, max_items=20)


@router.post("/api/chat")
async def chat(body: ChatRequest):
    email = body.email
    character = CHARACTERS.get(body.character)
    if not character:
        raise HTTPException(404, "Character not found.")

    history = [{"role": m.role, "content": m.content} for m in body.messages]
    system = PROMPT.format(character=character) + REACTION_RULE

    # take 1 credit, only if the user has one
    user = await asyncio.to_thread(
        users_collection.find_one_and_update,
        {"email": email, "credits": {"$gte": 1}},
        {"$inc": {"credits": -1}},
    )
    if not user:
        raise HTTPException(402, "You're out of credits. Upgrade your plan.")

    success = False
    try:
        res = await client.chat.completions.create(
            model=MODEL,
            reasoning_effort="none",
            max_completion_tokens=200,
            response_format={"type": "json_object"},
            messages=[{"role": "system", "content": system}, *history],
        )
        data = json.loads(res.choices[0].message.content or "{}")
        reply = str(data.get("reply") or "").strip()
        reply = re.sub(r"\s*[—–]\s*|\s+-{1,3}\s+|-{2,3}", ", ", reply).strip(", ")
        reaction = data.get("reaction")
        if not reply:
            raise ValueError("empty reply")
        success = True
        return {
            "reply": reply,
            "reaction": reaction if reaction in REACTIONS else None,
            "credits": user["credits"] - 1,
        }
    except Exception as e:
        print(f"[chat] {e}")
        raise HTTPException(502, "Couldn't reply. Try again.")
    finally:
        if not success:  # don't charge for a failed request
            await asyncio.to_thread(
                users_collection.update_one, {"email": email}, {"$inc": {"credits": 1}}
            )  