# engine.py
from datetime import datetime, timedelta
from .models import *
from .database import *
from sqlalchemy.orm import Session

class AllocationEngine:
    @staticmethod
    def get_available_slot(db, doctor_id, requested_time):
        """Finds the fixed 1-hour block for the requested time"""
        return db.query(  DoctorSchedule).filter(
              DoctorSchedule.doctor_id == doctor_id,
              DoctorSchedule.start_time <= requested_time,
              DoctorSchedule.end_time > requested_time
        ).first()

    @staticmethod
    def rebalance_queue(db, doctor_id, schedule_id):
        # 1. Fetch the schedule block
        schedule = db.query(  DoctorSchedule).get(schedule_id)
        doctor = db.query(  Doctor).get(doctor_id)

        # 2. Get all waiting tokens for THIS specific slot
        tokens = db.query(  Token).filter(
              Token.doctor_id == doctor_id,
              Token.status ==   TokenStatus.WAITING,
              Token.est_start_time >= schedule.start_time,
              Token.est_start_time < schedule.end_time
        ).order_by(
              Token.source.asc(),      # Priority: Emergency -> Paid -> Online -> etc.
              Token.requested_time.asc()
        ).all()

        # 3. Apply Elastic Timing
        # If an emergency pushed the previous slot late, we inherit that delay
        cursor = schedule.start_time
        
        for token in tokens:
            token.est_start_time = cursor
            # The 'Elastic' part: We can shorten consult times for Walk-ins 
            # if the slot is over-capacity to ensure we finish by schedule.end_time
            duration = doctor.avg_consult_minutes
            if len(tokens) > schedule.slot_capacity:
                duration = max(5, duration - 2) # Compress time slightly to fit
            
            cursor += timedelta(minutes=duration)
        
        db.commit()
    
    @staticmethod
    def adjust_for_overrun(db: Session, doctor_id: int, delay_minutes: int):
        """
        Shifts all subsequent WAITING tokens by the delay_minutes.
        """
        tokens = db.query(   Token).filter(
               Token.doctor_id == doctor_id,
               Token.status ==    TokenStatus.WAITING
        ).all()

        for token in tokens:
            token.est_start_time += timedelta(minutes=delay_minutes)
        
        db.commit()