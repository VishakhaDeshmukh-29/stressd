import pickle
import numpy as np
import pandas as pd
import os

# 🔴 CHANGE THIS PATH TO YOUR WESAD FOLDER
BASE_PATH = r"D:\Documents\Downloads\archive (1)\WESAD"

all_data = []

# Loop through subjects S2 to S17
for subject in os.listdir(BASE_PATH):
    subject_path = os.path.join(BASE_PATH, subject)

    if not subject.startswith("S"):
        continue

    pkl_file = os.path.join(subject_path, f"{subject}.pkl")

    if not os.path.exists(pkl_file):
        print(f"Skipping {subject} (no pkl found)")
        continue

    print(f"Processing {subject}...")

    with open(pkl_file, "rb") as f:
        data = pickle.load(f, encoding="latin1")

    ecg = np.array(data['signal']['chest']['ECG']).flatten()
    eda = np.array(data['signal']['chest']['EDA']).flatten()
    labels = np.array(data['label'])

    # Clean data
    ecg = ecg[~np.isnan(ecg)]
    eda = eda[~np.isnan(eda)]

    # Features
    sdnn = np.std(ecg)

    diff_ecg = np.diff(ecg)
    rmssd = np.sqrt(np.mean(diff_ecg**2)) if len(diff_ecg) > 0 else 0

    mean_rr = np.mean(ecg)
    eda_mean = np.mean(eda)

    stress = 1 if 2 in labels else 0

    all_data.append({
        "sdnn": sdnn,
        "rmssd": rmssd,
        "mean_rr": mean_rr,
        "eda_mean": eda_mean,
        "stress": stress
    })

# Save full dataset
df = pd.DataFrame(all_data)
df.to_csv("final_stress_dataset.csv", index=False)

print("✅ FINAL DATASET CREATED!")
print(df.head())