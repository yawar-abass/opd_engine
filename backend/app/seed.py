from datetime import datetime, timedelta
from .database import SessionLocal, engine
from . import models
# Ensure tables exist
models.Base.metadata.create_all(bind=engine)

def seed_real_world_data():
    db = SessionLocal()
    try:
        # 1. Clear existing data to avoid UNIQUE constraint errors
        db.query(models.Token).delete()
        db.query(models.DoctorSchedule).delete()
        db.query(models.Patient).delete()
        db.query(models.Doctor).delete()
        db.commit()

        # 2. Production-Grade Doctors
        doctors = [
            models.Doctor(name="Dr. Arisv", specialty="Cardiology", avg_consult_minutes=15),
            models.Doctor(name="Dr. Sarah Johnson", specialty="Pediatrics", avg_consult_minutes=12),
            models.Doctor(name="Dr. Michael Chen", specialty="Orthopedics", avg_consult_minutes=20),
        ]
        db.add_all(doctors)
        db.commit()

        # 3. Diverse Patient List
        patient_names = [
            ("Amit Sharma", "9876543210"), ("Priya Patel", "8765432109"), 
            ("Rahul Verma", "7654321098"), ("Sneha Reddy", "6543210987"),
            ("Vikram Singh", "5432109876"), ("Anjali Gupta", "4321098765"),
            ("Suresh Kumar", "3210987654"), ("Meena Devi", "2109876543")
        ]
        patients = [models.Patient(name=n, phone=p) for n, p in patient_names]
        db.add_all(patients)
        db.commit()

        # 4. Generate Hourly Slots (9 AM - 2 PM)
        now = datetime.now()
        base_time = now.replace(hour=9, minute=0, second=0, microsecond=0)
        
        for doc in doctors:
            for i in range(5):
                start = base_time + timedelta(hours=i)
                db.add(models.DoctorSchedule(
                    doctor_id=doc.id,
                    start_time=start,
                    end_time=start + timedelta(hours=1),
                    slot_capacity=6
                ))
        db.commit()

        # 5. Distribute Tokens for "Live Board" effect
        # Dr. Arisv (Cardiology) - High Load
        for i in range(4):
            db.add(models.Token(
                doctor_id=doctors[0].id,
                patient_id=patients[i].id,
                source=models.PatientType.ONLINE_BOOKING if i < 2 else models.PatientType.WALK_IN,
                status=models.TokenStatus.WAITING,
                est_start_time=now + timedelta(minutes=i*15)
            ))

        # Dr. Sarah (Pediatrics) - 1 Emergency and 1 Priority
        db.add(models.Token(
            doctor_id=doctors[1].id,
            patient_id=patients[4].id,
            source=models.PatientType.EMERGENCY,
            status=models.TokenStatus.WAITING,
            est_start_time=now + timedelta(minutes=2) # Immediate
        ))
        db.add(models.Token(
            doctor_id=doctors[1].id,
            patient_id=patients[5].id,
            source=models.PatientType.PAID_PRIORITY,
            status=models.TokenStatus.WAITING,
            est_start_time=now + timedelta(minutes=15)
        ))

        # Dr. Michael (Orthopedics) - Steady Queue
        db.add(models.Token(
            doctor_id=doctors[2].id,
            patient_id=patients[6].id,
            source=models.PatientType.FOLLOW_UP,
            status=models.TokenStatus.WAITING,
            est_start_time=now + timedelta(minutes=10)
        ))

        db.commit()
        print("✅ Production simulation data seeded successfully!")

    except Exception as e:
        print(f"❌ Seed failed: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_real_world_data()