import pickle
import numpy as np
import pandas as pd
import os

# 🔴 PUT YOUR PATH HERE (correct one)
DATASET_PATH = r"D:\Documents\Downloads\archive (1)\WESAD\S2\S2.pkl"

# ✅ Check if file exists
print("Checking file path...")
print("Path exists:", os.path.exists(DATASET_PATH))

if not os.path.exists(DATASET_PATH):
    print("❌ ERROR: File not found. Check your path!")
    exit()

# ✅ Load dataset
print("Loading dataset...")
with open(DATASET_PATH, "rb") as f:
    data = pickle.load(f, encoding="latin1")

print("✅ Dataset loaded successfully!")

# ✅ Extract signals
ecg = data['signal']['chest']['ECG']
eda = data['signal']['chest']['EDA']
labels = data['label']

# Convert to numpy
ecg = np.array(ecg)
eda = np.array(eda)
labels = np.array(labels)

print("ECG shape:", ecg.shape)
print("EDA shape:", eda.shape)

# 🔥 FEATURE EXTRACTION
print("Extracting features...")

sdnn = np.std(ecg)
diff_ecg = np.diff(ecg.flatten())

if len(diff_ecg) > 0:
    rmssd = np.sqrt(np.mean(diff_ecg**2))
else:
    rmssd = 0
mean_rr = np.mean(ecg)
eda_mean = np.mean(eda)

# Label (2 = stress in WESAD)
stress = 1 if 2 in labels else 0

# ✅ Create dataset
df = pd.DataFrame([{
    "sdnn": sdnn,
    "rmssd": rmssd,
    "mean_rr": mean_rr,
    "eda_mean": eda_mean,
    "stress": stress
}])

# ✅ Save CSV
output_file = "stress_dataset.csv"
df.to_csv(output_file, index=False)

print("✅ Dataset created successfully!")
print(df)
print(f"📁 Saved as: {output_file}")