from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.services.otp_service import send_otp, verify_otp


router = APIRouter(
    prefix="/api/auth",
    tags=["OTP Verification"]
)


class SendOTPRequest(BaseModel):

    phone: str = Field(
        pattern=r"^\+91[6-9][0-9]{9}$"
    )


class VerifyOTPRequest(SendOTPRequest):

    otp: str = Field(
        pattern=r"^[0-9]{6}$"
    )


@router.post("/send-otp")
def request_otp(data: SendOTPRequest):

    return send_otp(data.phone)


@router.post("/verify-otp")
def confirm_otp(data: VerifyOTPRequest):

    return verify_otp(data.phone, data.otp)