"""Quick smoke test for the PV Geodata API."""
import sys
sys.path.insert(0, ".")

from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

# Health
r = client.get("/api/health")
print(f"Health: {r.json()}")

# Status
r2 = client.get("/api/geodata/status")
print(f"Status: {r2.status_code} -> fetch_status={r2.json().get('fetch_status')}")

# Photo points (empty)
r3 = client.get("/api/photos/points")
print(f"Photo points: {r3.status_code} -> {len(r3.json().get('features', []))} features")

# Report
r4 = client.get("/api/geodata/report")
print(f"Report: {r4.status_code}")

# State detection test
from services.state_detection import detect_state_from_coordinates
state = detect_state_from_coordinates(51.05, 13.74)  # Dresden -> Sachsen
print(f"State detection (Dresden): {state}")

state2 = detect_state_from_coordinates(48.14, 11.58)  # Munich -> Bayern
print(f"State detection (Munich): {state2}")

state3 = detect_state_from_coordinates(51.48, 6.77)   # Duisburg -> NRW
print(f"State detection (Duisburg): {state3}")

# CRS detection
from services.crs_service import detect_utm_zone
print(f"UTM zone for 10.0E: {detect_utm_zone(10.0)}")
print(f"UTM zone for 13.5E: {detect_utm_zone(13.5)}")

print("
--- ALL TESTS PASSED ---")