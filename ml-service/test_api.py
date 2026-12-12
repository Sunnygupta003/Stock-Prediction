"""
End-to-End Verification Test for NeuroGuard FastAPI Service
Starts uvicorn on localhost:8000 in a background process/thread and tests:
- GET /
- GET /health
- GET /model-info
- POST /predict
"""

import json
import time
import urllib.request
import urllib.error
import threading
import uvicorn
from api.main import app

class ServerThread(threading.Thread):
    def __init__(self):
        super().__init__()
        config = uvicorn.Config(app, host="127.0.0.1", port=8000, log_level="warning")
        self.server = uvicorn.Server(config)
        self.daemon = True

    def run(self):
        self.server.run()

    def stop(self):
        self.server.should_exit = True

def run_tests():
    server = ServerThread()
    server.start()
    
    # Wait for server to start
    for _ in range(30):
        try:
            with urllib.request.urlopen("http://127.0.0.1:8000/health", timeout=1) as resp:
                if resp.status == 200:
                    break
        except Exception:
            time.sleep(0.5)
    else:
        print("[FAIL] Server failed to start in 15 seconds")
        return False

    print("[OK] Server started on http://127.0.0.1:8000")

    # 1. GET /
    with urllib.request.urlopen("http://127.0.0.1:8000/") as resp:
        body = json.loads(resp.read().decode())
        print("\n--- GET / ---")
        print(json.dumps(body, indent=2))
        assert body["service"] == "NeuroGuard ML Service"

    # 2. GET /health
    with urllib.request.urlopen("http://127.0.0.1:8000/health") as resp:
        body = json.loads(resp.read().decode())
        print("\n--- GET /health ---")
        print(json.dumps(body, indent=2))
        assert body["status"] == "healthy"
        assert body["model_loaded"] is True

    # 3. GET /model-info
    with urllib.request.urlopen("http://127.0.0.1:8000/model-info") as resp:
        body = json.loads(resp.read().decode())
        print("\n--- GET /model-info ---")
        print(json.dumps(body, indent=2))
        assert body["model_name"] == "stroke_model"

    # 4. POST /predict
    payload = {
        "gender": "Male",
        "age": 67.0,
        "hypertension": 0,
        "heart_disease": 1,
        "ever_married": "Yes",
        "work_type": "Private",
        "Residence_type": "Urban",
        "avg_glucose_level": 228.69,
        "bmi": 36.6,
        "smoking_status": "formerly smoked"
    }
    req = urllib.request.Request(
        "http://127.0.0.1:8000/predict",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as resp:
        body = json.loads(resp.read().decode())
        print("\n--- POST /predict ---")
        print(json.dumps(body, indent=2))
        assert "prediction" in body
        assert "probability" in body
        assert "shap_values" in body

    # 5. POST /predict with invalid input (should return 422)
    invalid_payload = payload.copy()
    invalid_payload["gender"] = "Alien"
    req_invalid = urllib.request.Request(
        "http://127.0.0.1:8000/predict",
        data=json.dumps(invalid_payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    try:
        urllib.request.urlopen(req_invalid)
        print("[FAIL] Invalid input was not rejected!")
        return False
    except urllib.error.HTTPError as e:
        print(f"\n--- POST /predict (Invalid validation test) ---")
        print(f"Status: {e.code} (Correctly rejected with validation error)")
        assert e.code == 422

    server.stop()
    print("\n[ALL TESTS PASSED SUCCESSFULLY!]")
    return True

if __name__ == "__main__":
    success = run_tests()
    if not success:
        exit(1)
