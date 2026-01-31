from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional, List
from .models import PatientType, TokenStatus

# --- Patient Schemas ---
class PatientBase(BaseModel):
    name: str
    phone: str

class PatientCreate(PatientBase):
    pass

class Patient(PatientBase):
    id: int
    class Config:
        from_attributes = True

# --- Token Schemas ---
class TokenBase(BaseModel):
    doctor_id: int
    source: PatientType

class TokenCreate(TokenBase):
    patient_id: int
    slot_start_time: datetime

class TokenResponse(TokenBase):
    id: int
    patient_id: int
    status: TokenStatus
    est_start_time: Optional[datetime]
    
    class Config:
        from_attributes = True

# --- Doctor Schemas ---
class DoctorBase(BaseModel):
    name: str
    specialty: str
    avg_consult_minutes: int

class Doctor(DoctorBase):
    id: int
    class Config:
        from_attributes = True