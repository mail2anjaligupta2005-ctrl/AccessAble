from sklearn.ensemble import RandomForestClassifier
import numpy as np

# Demonstration training data (synthetic examples)
X = np.array([
    [0, 0, 0, 0, 0, 0],
    [1, 0, 0, 0, 0, 0],
    [2, 1, 0, 0, 0, 0],
    [3, 1, 1, 0, 0, 0],
    [4, 2, 1, 1, 0, 0],
    [5, 3, 2, 1, 1, 0],
    [6, 4, 3, 2, 1, 1],
    [7, 5, 4, 3, 2, 1],
    [1, 1, 0, 0, 0, 0],
    [2, 2, 1, 0, 1, 0],
    [3, 2, 2, 1, 1, 0],
    [5, 4, 3, 2, 2, 1],
    [0, 1, 0, 0, 0, 0],
    [4, 3, 2, 1, 1, 1],
    [6, 2, 3, 1, 0, 1],
    [2, 0, 1, 0, 0, 0]
])

y = np.array([
    0, 0, 0, 0, 1, 1, 1, 1,
    0, 0, 1, 1, 0, 1, 1, 0
])

model = RandomForestClassifier(
    n_estimators=100,
    random_state=42
)

model.fit(X, y)


def predict_risk(features):
    prediction = model.predict([features])[0]
    probabilities = model.predict_proba([features])[0]

    return {
        "risk_level": "High" if prediction == 1 else "Low",
        "model_confidence": round(float(max(probabilities)) * 100, 2)
    }