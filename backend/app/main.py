from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from .models import *
from .database import *
from . import schemas

from .engine import *
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="OPD Token Allocation System")



# Create tables on startup
Base.metadata.create_all(bind= engine)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with your frontend URL
    allow_methods=["*"],
    allow_headers=["*"],


) 

@app.get("/dashboard/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    """Provides high-level counts for the Home Page cards"""
    doctors = db.query(Doctor).all()
    stats = []
    for doc in doctors:
        waiting_count = db.query(Token).filter(
            Token.doctor_id == doc.id, 
            Token.status == TokenStatus.WAITING
        ).count()
        
        stats.append({
            "doctor_name": doc.name,
            "specialty": doc.specialty,
            "waiting_patients": waiting_count,
            "load_percentage": min(100, (waiting_count / 10) * 100)
        })
    return stats

@app.get("/dashboard/public-status")
def get_public_status(db: Session = Depends(get_db)):
    doctors = db.query(Doctor).all()
    results = []
    for doc in doctors:
        # Get actual waiting tokens for this specific doctor
        active_tokens = db.query(Token).filter(
            Token.doctor_id == doc.id,
            Token.status == TokenStatus.WAITING
        ).order_by(Token.est_start_time).limit(3).all() # Get top 3
        
        results.append({
            "doctor_name": doc.name,
            "specialty": doc.specialty,
            "waiting_count": len(active_tokens),
            "tokens": active_tokens, # Actual token objects
            "load_percentage": min(100, (len(active_tokens) / 10) * 100)
        })
    return results

# --- DOCTOR ENDPOINTS ---

@app.post("/doctors/", response_model=schemas.Doctor)
def create_doctor(doctor:   schemas.DoctorBase, db: Session = Depends( get_db)):
    db_doctor =    Doctor(**doctor.model_dump())
    db.add(db_doctor)
    db.commit()
    db.refresh(db_doctor)
    return db_doctor

@app.get("/doctors/", response_model=list[  schemas.Doctor])
def list_doctors(db: Session = Depends( get_db)):
    return db.query(Doctor).all()

# --- PATIENT ENDPOINTS ---

@app.post("/patients/", response_model=schemas.Patient)
def create_patient(patient: schemas.PatientCreate, db: Session = Depends(get_db)):
    # 1. Search for existing patient by phone
    existing_patient = db.query(Patient).filter(Patient.phone == patient.phone).first()
    
    if existing_patient:
        # 2. Return the existing patient instead of crashing
        # This allows the booking flow to continue seamlessly
        return existing_patient
    
    # 3. If they don't exist, create them
    db_patient = Patient(**patient.model_dump())
    db.add(db_patient)
    db.commit()
    db.refresh(db_patient)
    return db_patient

# --- TOKEN ENGINE ENDPOINTS ---
# main.py
@app.post("/tokens/book", response_model=  schemas.TokenResponse)
def book_token(token_data:   schemas.TokenCreate, db: Session = Depends(get_db)):
    # 1. Fetch the specific schedule block
    schedule = db.query(   DoctorSchedule).filter(
           DoctorSchedule.doctor_id == token_data.doctor_id,
           DoctorSchedule.start_time == token_data.slot_start_time
    ).first()

    if not schedule:
        raise HTTPException(status_code=404, detail="Time slot not found for this doctor")

    # 2. Capacity Check
    current_count = db.query(Token).filter(
           Token.doctor_id == token_data.doctor_id,
           Token.status ==    TokenStatus.WAITING,
           Token.est_start_time >= schedule.start_time,
           Token.est_start_time < schedule.end_time
    ).count()

    # Logic: Only Emergency and Paid Priority can bypass the hard limit
    if current_count >= schedule.slot_capacity:
        if token_data.source not in [   PatientType.EMERGENCY,    PatientType.PAID_PRIORITY]:
            raise HTTPException(status_code=400, detail="Slot is at maximum capacity")

    # 3. Create Token
    new_token =    Token(
        doctor_id=token_data.doctor_id,
        patient_id=token_data.patient_id,
        source=token_data.source,
        status=TokenStatus.WAITING,
        # Temporarily set to slot start; engine will refine this
        est_start_time=token_data.slot_start_time 
    )
    db.add(new_token)
    db.commit()

    # 4. Trigger the Elastic Rebalance
    AllocationEngine.rebalance_queue(db, token_data.doctor_id, schedule.id)
    
    db.refresh(new_token)
    return new_token

@app.post("/emergency")
def handle_emergency(doctor_id: int, patient_id: int, db: Session = Depends( get_db)):
    # Emergency bypass: Insert with Priority 0 (Emergency)
    now = datetime.now().replace(minute=0, second=0, microsecond=0)
    schedule = db.query(DoctorSchedule).filter(
        DoctorSchedule.doctor_id == doctor_id,
        DoctorSchedule.start_time <= now,
        DoctorSchedule.end_time > now
    ).first()
    
    if not schedule: raise HTTPException(status_code=400, detail="No active slot")
    emergency_token =    Token(
        doctor_id=doctor_id,
        patient_id=patient_id,
        source=   PatientType.EMERGENCY,
        status=   TokenStatus.WAITING,
        est_start_time=now
    )
    db.add(emergency_token)
    db.commit()
    
    # Rebalance logic pushes Emergency to the front
    AllocationEngine.rebalance_queue(db, doctor_id,schedule.id)
    return {"status": "Emergency inserted, subsequent tokens shifted."}

@app.get("/queue/{doctor_id}")
def view_queue(doctor_id: int, db: Session = Depends( get_db)):
    queue = db.query(   Token).filter(
           Token.doctor_id == doctor_id,
           Token.status ==    TokenStatus.WAITING
    ).order_by(   Token.est_start_time).all()
    return queue

@app.post("/tokens/{token_id}/complete")
def complete_consultation(token_id: int, db: Session = Depends(get_db)):
    token = db.query(   Token).get(token_id)
    if not token:
        raise HTTPException(status_code=404, detail="Token not found")

    doctor = db.query(   Doctor).get(token.doctor_id)
    now = datetime.now()
    
    # Calculate Expected End Time
    expected_end = token.est_start_time + timedelta(minutes=doctor.avg_consult_minutes)
    
    # If 'now' is later than 'expected_end', we have an overrun
    if now > expected_end:
        delay_delta = (now - expected_end).total_seconds() / 60
        # Trigger the ripple effect for the rest of the queue
        AllocationEngine.adjust_for_overrun(db, token.doctor_id, int(delay_delta))

    token.status =    TokenStatus.COMPLETED
    token.actual_end_time = now
    db.commit()

    return {"status": "Consultation completed", "overrun_detected": now > expected_end}

@app.get("/doctors/{doctor_id}/slots")
def get_doctor_slots(doctor_id: int, db: Session = Depends(get_db)):
    # Fetch all future slots for this doctor
    slots = db.query(DoctorSchedule).filter(
       DoctorSchedule.doctor_id == doctor_id
    ).order_by(DoctorSchedule.start_time.asc()).all()
    return slots