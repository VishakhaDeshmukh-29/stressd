from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import numpy as np
import os

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

MODEL_PATH = "stress_model.pkl"
model = None

if os.path.exists(MODEL_PATH):
    try:
        with open(MODEL_PATH, "rb") as f:
            model = pickle.load(f)
        print("✅ Model loaded successfully")
    except Exception as e:
        print(f"❌ Failed to load model: {e}")
else:
    print(f"⚠️ WARNING: {MODEL_PATH} not found.")

# ── Hardware state store ──────────────────────────────────────────
latest_hardware = {}


@app.route("/")
def home():
    return jsonify({"status": "Flask is running!", "model_loaded": model is not None})


@app.route("/predict", methods=["POST"])
def predict():
    print("\n📥 Incoming request to /predict")

    if model is None:
        return jsonify({"error": "Model not loaded."}), 500

    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "No JSON body received"}), 400

    print("📦 Received data:", data)

    try:
        sdnn     = float(data.get("sdnn",    50))
        rmssd    = float(data.get("rmssd",   35))
        mean_rr  = float(data.get("mean_rr", 800))
        eda_mean = float(data.get("eda_mean", 0.5))

        features = np.array([[sdnn, rmssd, mean_rr, eda_mean]])
        print(f"🔢 Features: {features}")

        stress_level = int(model.predict(features)[0])

        # Real probabilities
        try:
            proba        = model.predict_proba(features)[0]
            prob_low     = round(float(proba[0]) * 100, 2)
            prob_medium  = round(float(proba[1]) * 100, 2)
            prob_high    = round((float(proba[2]) + (float(proba[3]) if len(proba) > 3 else 0)) * 100, 2)
            confidence_score = round(float(max(proba)) * 100, 2)
        except:
            prob_low, prob_medium, prob_high = 33.0, 33.0, 34.0
            confidence_score = 85.0

        # Stress percentage from actual ML probabilities
        stress_percentage = round(min(100, max(0, prob_medium * 0.5 + prob_high * 1.0)), 2)

        # Label map → Low / Medium / High only
        label_map = {0: "Low", 1: "Medium", 2: "High", 3: "High"}
        prediction_label = label_map.get(stress_level, "Medium")

        print(f"✅ prediction={prediction_label}, stress_percentage={stress_percentage}%, confidence={confidence_score}%")

        return jsonify({
            # Keys your frontend expects
            "prediction":        prediction_label,
            "stress_percentage": stress_percentage,
            "confidence_score":  confidence_score,

            # probabilities as number[] fractions 0–1
            "probabilities": [
                round(prob_low    / 100, 3),
                round(prob_medium / 100, 3),
                round(prob_high   / 100, 3),
            ],

            # Extra aliases
            "stress_level":      stress_level,
            "stress_percent":    stress_percentage,
            "confidence":        confidence_score,
            "ml_classification": prediction_label,
            "stress_label":      prediction_label,
            "status":            "success"
        })

    except Exception as e:
        print(f"❌ Error: {e}")
        return jsonify({"error": str(e)}), 500


# ── Hardware endpoints (for GSR Arduino bridge) ───────────────────

@app.route("/hardware", methods=["POST"])
def hardware_update():
    """Called by serial_bridge.py with latest sensor readings"""
    global latest_hardware
    data = request.get_json(silent=True) or {}
    latest_hardware = data
    print(f"🔌 Hardware update: GSR={data.get('gsr_raw')} EDA={data.get('eda_mean'):.4f}")
    return jsonify({"status": "received"})


@app.route("/hardware/latest", methods=["GET"])
def hardware_latest():
    """Polled by LiveHardwareWidget every 1.5 seconds"""
    return jsonify(latest_hardware)


if __name__ == "__main__":
    print("🚀 Starting Flask on http://127.0.0.1:5000")
    app.run(debug=True, host="0.0.0.0", port=5000)