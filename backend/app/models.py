from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Boolean
from sqlalchemy.orm import relationship, declarative_base
import enum
from datetime import datetime

Base = declarative_base()
# lowest number has highest priority
class PatientType(enum.IntEnum):
    EMERGENCY = 0
    PAID_PRIORITY = 1
    ONLINE_BOOKING = 2
    FOLLOW_UP = 3
    WALK_IN = 4

class TokenStatus(enum.Enum):
    WAITING = "waiting"
    IN_CONSULTATION = "in_consultation"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"

class Patient(Base):
    __tablename__ = "patients"
    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    phone = Column(String, unique=True)
    email = Column(String, nullable=True)
    tokens = relationship("Token", back_populates="patient")


class Doctor(Base):
    __tablename__ = "doctors"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    specialty = Column(String)  
    avg_consult_minutes = Column(Integer, default=15)
    is_available = Column(Boolean, default=True)

    tokens = relationship("Token", back_populates="doctor")

class Token(Base):
    __tablename__ = "tokens"
    id = Column(Integer, primary_key=True)
    patient_id = Column(Integer, ForeignKey("patients.id"))
    doctor_id = Column(Integer, ForeignKey("doctors.id"))
    source = Column(Enum(PatientType))
    status = Column(Enum(TokenStatus), default=TokenStatus.WAITING)
    
    # Timing logic
    requested_time = Column(DateTime, default=datetime.utcnow)
    est_start_time = Column(DateTime)
    actual_start_time = Column(DateTime, nullable=True)
    actual_end_time = Column(DateTime, nullable=True) 

    patient = relationship("Patient", back_populates="tokens")
    doctor = relationship("Doctor", back_populates="tokens")

class DoctorSchedule(Base):
    __tablename__ = "doctor_schedules"
    id = Column(Integer, primary_key=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"))
    start_time = Column(DateTime) # e.g., 2024-05-20 09:00:00
    end_time = Column(DateTime)   # e.g., 2024-05-20 10:00:00
    slot_capacity = Column(Integer, default=10) # Max tokens for this hour