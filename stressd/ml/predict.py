import joblib
import numpy as np

model = joblib.load("stress_model.pkl")

# Example input
data = np.array([[40,30,750,7,150,30,6,2,6]])

prediction = model.predict(data)

print("Prediction:", prediction[0])