import serial
import serial.tools.list_ports
import json
import requests
import time

BAUD_RATE    = 9600
FLASK_URL    = 'http://localhost:5000/predict'
HARDWARE_URL = 'http://localhost:5000/hardware'

def find_arduino():
    ports = list(serial.tools.list_ports.comports())
    for p in ports:
        desc = p.description.lower()
        if any(x in desc for x in ['arduino', 'ch340', 'usb serial', 'usbserial']):
            print(f"✅ Found Arduino on {p.device} — {p.description}")
            return p.device
    print("⚠️  Arduino not auto-detected. Available ports:")
    for i, p in enumerate(ports):
        print(f"   [{i}] {p.device} — {p.description}")
    if ports:
        choice = input("Enter port number to use: ")
        return ports[int(choice)].device
    raise Exception("No serial ports found.")

def send_to_flask(data: dict):
    finger = data.get("finger", True)

    if not finger:
        try:
            requests.post(HARDWARE_URL, json={
                "gsr_raw": 0, "eda_mean": 0.0, "bpm": 0,
                "sdnn": 0.0, "rmssd": 0.0, "mean_rr": 0.0,
                "connected": True, "finger": False,
            }, timeout=2)
        except Exception:
            pass
        return

    payload = {
        "sdnn":         data.get("sdnn",     45.0),
        "rmssd":        data.get("rmssd",    35.0),
        "mean_rr":      data.get("mean_rr",  780.0),
        "eda_mean":     data.get("eda_mean", 0.5),
        "sleep_hours":  7,
        "caffeine_mg":  150,
        "exercise_min": 30,
        "screen_hours": 6,
        "water_liters": 2,
        "social_score": 6,
    }

    try:
        r = requests.post(FLASK_URL, json=payload, timeout=5)
        result = r.json()
        requests.post(HARDWARE_URL, json={
            "gsr_raw":   data.get("gsr_raw",  0),
            "eda_mean":  data.get("eda_mean", 0.5),
            "bpm":       data.get("bpm",      0),
            "sdnn":      data.get("sdnn",     0.0),
            "rmssd":     data.get("rmssd",    0.0),
            "mean_rr":   data.get("mean_rr",  0.0),
            "connected": True,
            "finger":    True,
        }, timeout=2)
    except Exception as e:
        print(f"   ❌ Flask error: {e}")

def main():
    port = find_arduino()
    print(f"\n🔌 Connecting to {port} at {BAUD_RATE} baud...")
    ser = serial.Serial(port, BAUD_RATE, timeout=2)
    time.sleep(2)
    print("✅ Connected! Reading sensors...\n")
    print("─" * 60)

    while True:
        try:
            raw  = ser.readline()
            line = raw.decode('utf-8', errors='replace').strip()  # ✅ no more utf-8 crash

            if not line or line.startswith('#') or not line.startswith('{'):
                continue

            data    = json.loads(line)
            bpm     = data.get('bpm',      0)
            gsr_raw = data.get('gsr_raw',  0)
            eda     = data.get('eda_mean', 0.0)
            sdnn    = data.get('sdnn',     0.0)
            rmssd   = data.get('rmssd',    0.0)
            mean_rr = data.get('mean_rr',  0.0)
            finger  = data.get('finger',   True)

            if finger:
                bar = '█' * int(eda * 20) + '░' * (20 - int(eda * 20))
                print(f"📡 BPM:{bpm:3d} | GSR:{gsr_raw:4d} | EDA:{eda:.4f} | SDNN:{sdnn:.1f} | RMSSD:{rmssd:.1f} | MeanRR:{mean_rr:.0f} | [{bar}]")
            else:
                print("✋ No finger — values reset to 0")

            send_to_flask(data)

        except json.JSONDecodeError:
            pass
        except KeyboardInterrupt:
            print("\n👋 Stopped.")
            ser.close()
            break
        except Exception as e:
            print(f"❌ {e}")
            time.sleep(1)

if __name__ == "__main__":
    main()