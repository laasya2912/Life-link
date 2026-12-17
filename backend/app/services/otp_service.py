import secrets
import time
import hmac
from threading import Lock

from fastapi import HTTPException

otp_store = {}
verified_phones = {}
lock = Lock()

OTP_EXPIRY = 300
RESEND_COOLDOWN = 60
MAX_ATTEMPTS = 3


def send_otp(phone: str):

    with lock:

        now = time.time()
        existing = otp_store.get(phone)

        if existing and now - existing["created_at"] < RESEND_COOLDOWN:
            raise HTTPException(
                429,
                "Please wait 60 seconds before resending OTP"
            )

        otp = str(secrets.randbelow(900000) + 100000)

        verified_phones.pop(phone, None)

        otp_store[phone] = {
            "otp": otp,
            "created_at": now,
            "expires_at": now + OTP_EXPIRY,
            "attempts": 0
        }

        print(f"\n[DEMO OTP] {phone}: {otp}\n")

        return {
            "message": "Demo OTP generated successfully",
            "expires_in": OTP_EXPIRY,
            "is_simulated": True
        }


def verify_otp(phone: str, otp: str):

    with lock:

        record = otp_store.get(phone)

        if not record:
            raise HTTPException(400, "Request OTP first")

        if time.time() >= record["expires_at"]:
            otp_store.pop(phone, None)
            raise HTTPException(400, "OTP expired")

        if record["attempts"] >= MAX_ATTEMPTS:
            raise HTTPException(429, "Maximum attempts reached")

        record["attempts"] += 1

        if not hmac.compare_digest(record["otp"], otp):
            raise HTTPException(400, "Invalid OTP")

        token = secrets.token_urlsafe(32)

        verified_phones[phone] = {
            "token": token,
            "expires_at": time.time() + 300
        }

        otp_store.pop(phone, None)

        return {
            "message": "Demo OTP verified successfully",
            "verified": True,
            "verification_token": token,
            "is_simulated": True
        }


def consume_verification(phone: str, token: str):

    with lock:

        record = verified_phones.get(phone)

        if not record:
            raise HTTPException(400, "Verify phone number first")

        if time.time() >= record["expires_at"]:
            verified_phones.pop(phone, None)
            raise HTTPException(400, "Verification expired")

        if not hmac.compare_digest(record["token"], token):
            raise HTTPException(400, "Invalid verification token")

        verified_phones.pop(phone, None)