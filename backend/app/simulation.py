import httpx
import time
from datetime import datetime

BASE_URL = "http://127.0.0.1:8000"

def run_simulation():
    print("🚀 Starting OPD Simulation...")

    # 1. Setup: Create 3 Doctors
    doctors = [
        {"name": "Dr. Smith (Cardio)", "specialty": "Cardiology", "avg_consult_minutes": 15},
        {"name": "Dr. Jones (Ortho)", "specialty": "Orthopedics", "avg_consult_minutes": 20},
        {"name": "Dr. Lee (GP)", "specialty": "General", "avg_consult_minutes": 10},
    ]
    doc_ids = []
    for d in doctors:
        r = httpx.post(f"{BASE_URL}/doctors/", json=d)
        doc_ids.append(r.json()["id"])
    print(f"✅ Created {len(doc_ids)} doctors.")

    # 2. Setup: Create 5 Patients
    patient_ids = []
    for i in range(5):
        p = {"name": f"Patient {i}", "phone": f"987654321{i}"}
        r = httpx.post(f"{BASE_URL}/patients/", json=p)
        patient_ids.append(r.json()["id"])
    print("✅ Registered patients.")

    # 3. Booking: Standard Walk-ins and Online Bookings
    print("\n📅 Booking initial tokens...")
    for p_id in patient_ids[:4]:
        # Booking for Doctor 1
        httpx.post(f"{BASE_URL}/tokens/book", json={
            "doctor_id": doc_ids[0],
            "patient_id": p_id,
            "source": 4  # WALK_IN
        })
    
    # 4. Show Initial Queue
    initial_q = httpx.get(f"{BASE_URL}/queue/{doc_ids[0]}").json()
    print(f"Initial Queue for Dr. Smith: {[t['est_start_time'] for t in initial_q]}")

    # 5. THE CHAOS EVENT: Emergency Arrival
    print("\n🚨 EMERGENCY ARRIVING for Dr. Smith!")
    httpx.post(f"{BASE_URL}/emergency", params={
        "doctor_id": doc_ids[0],
        "patient_id": patient_ids[4]
    })

    # 6. Show Shifted Queue
    final_q = httpx.get(f"{BASE_URL}/queue/{doc_ids[0]}").json()
    print(f"Shifted Queue for Dr. Smith: {[t['est_start_time'] for t in final_q]}")
    print("\nNote: You will see the Emergency at the front and others pushed back.")

if __name__ == "__main__":
    try:
        run_simulation()
    except Exception as e:
        print(f"Error: Is the FastAPI server running? {e}")