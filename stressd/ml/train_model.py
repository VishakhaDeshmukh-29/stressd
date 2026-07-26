import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import pickle

np.random.seed(42)

# ✅ Generate a proper balanced dataset (800 samples, 4 classes)
def make_samples(n, sdnn_m, rmssd_m, mean_rr_m, eda_m, label):
    return pd.DataFrame({
        'sdnn':     np.clip(np.random.normal(sdnn_m,    8, n), 5,  120),
        'rmssd':    np.clip(np.random.normal(rmssd_m,   7, n), 5,  100),
        'mean_rr':  np.clip(np.random.normal(mean_rr_m, 50,n), 400,1200),
        'eda_mean': np.clip(np.random.normal(eda_m,   0.07,n), 0.05,1.0),
        'stress':   label
    })

df = pd.concat([
    make_samples(200, 68, 58, 920, 0.18, 0),   # Low
    make_samples(200, 46, 36, 780, 0.42, 1),   # Moderate
    make_samples(200, 28, 20, 660, 0.65, 2),   # High
    make_samples(200, 16, 11, 560, 0.86, 3),   # Very High
], ignore_index=True)

df.to_csv("final_stress_dataset.csv", index=False)
print("✅ Dataset created:", df['stress'].value_counts().sort_index().to_dict())

# ✅ Train model
X = df[['sdnn', 'rmssd', 'mean_rr', 'eda_mean']]
y = df['stress']

from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)

model = RandomForestClassifier(n_estimators=200, max_depth=8, class_weight="balanced", random_state=42)
model.fit(X_train, y_train)

print(f"Accuracy: {model.score(X_test, y_test)*100:.2f}%")

# Sanity check
names = ["Low", "Moderate", "High", "Very High"]
tests = [([70,60,950,0.15],"LOW"), ([45,35,780,0.45],"MODERATE"),
         ([28,20,670,0.65],"HIGH"), ([15,10,560,0.88],"VERY HIGH")]
print("\n🧪 Sanity checks:")
for f, expected in tests:
    pred = model.predict([f])[0]
    conf = max(model.predict_proba([f])[0])*100
    print(f"  Expected {expected:10s} → Got: {names[pred]} ({conf:.1f}%)")

with open("stress_model.pkl", "wb") as f:
    pickle.dump(model, f)
print("\n✅ stress_model.pkl saved! Restart Flask now.")