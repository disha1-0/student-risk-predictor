"""
train_model.py
Phase 2 of the project: clean data, train & compare models, export the best one.

Run:  python train_model.py
Outputs:
    models/student_model.pkl      <- full pipeline (preprocessing + classifier)
    models/model_meta.json        <- feature names, class order, metrics
    reports/model_comparison.csv  <- metrics table for your report
    reports/confusion_matrix.png  <- best model's confusion matrix
"""
import json
import warnings

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    ConfusionMatrixDisplay,
    accuracy_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

warnings.filterwarnings("ignore")
SEED = 42

# XGBoost is optional here so the script still runs if it isn't installed yet.
try:
    from xgboost import XGBClassifier

    HAS_XGB = True
except ImportError:
    HAS_XGB = False
    print("[!] xgboost not installed -> skipping it. Run: pip install xgboost")

# ---------------------------------------------------------------
# 1. LOAD & CLEAN
# ---------------------------------------------------------------
df = pd.read_csv("data/students.csv")
print(f"Loaded: {df.shape}")

df = df.drop_duplicates()
print(f"After removing duplicates: {df.shape}")

NUMERIC = [
    "semester",
    "attendance_pct",
    "internal_marks",
    "lab_score",
    "assignment_delay_rate",
    "study_hours_per_week",
    "prior_gpa",
]
CATEGORICAL = ["department"]
TARGET = "risk_level"

# Encode target in a FIXED order so 0 < 1 < 2 means Low < Medium < High
CLASSES = ["Low", "Medium", "High"]
y = df[TARGET].map({c: i for i, c in enumerate(CLASSES)})
X = df[NUMERIC + CATEGORICAL]

# ---------------------------------------------------------------
# 2. PREPROCESSING PIPELINE
#    (impute -> scale for numbers; one-hot for categories)
# ---------------------------------------------------------------
preprocess = ColumnTransformer(
    [
        (
            "num",
            Pipeline(
                [("impute", SimpleImputer(strategy="median")), ("scale", StandardScaler())]
            ),
            NUMERIC,
        ),
        ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
    ]
)

# ---------------------------------------------------------------
# 3. TRAIN / TEST SPLIT (80/20, stratified)
# ---------------------------------------------------------------
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=SEED, stratify=y
)
print(f"Train: {X_train.shape[0]}  |  Test: {X_test.shape[0]}")

# ---------------------------------------------------------------
# 4. MODELS TO COMPARE
# ---------------------------------------------------------------
models = {
    "Logistic Regression": LogisticRegression(max_iter=1000, class_weight="balanced"),
    "Decision Tree": DecisionTreeClassifier(
        max_depth=6, class_weight="balanced", random_state=SEED
    ),
    "Random Forest": RandomForestClassifier(
        n_estimators=300, class_weight="balanced", random_state=SEED, n_jobs=-1
    ),
}
if HAS_XGB:
    models["XGBoost"] = XGBClassifier(
        n_estimators=300,
        max_depth=4,
        learning_rate=0.08,
        subsample=0.9,
        colsample_bytree=0.9,
        eval_metric="mlogloss",
        random_state=SEED,
    )

# ---------------------------------------------------------------
# 5. TRAIN + EVALUATE
#    "High-risk recall" = of all truly High-risk students, how many
#    did we catch? This is the metric that matters most here, since
#    missing an at-risk student is the costly mistake.
# ---------------------------------------------------------------
rows, fitted = [], {}
for name, clf in models.items():
    pipe = Pipeline([("prep", preprocess), ("model", clf)])
    pipe.fit(X_train, y_train)
    pred = pipe.predict(X_test)
    proba = pipe.predict_proba(X_test)
    rows.append(
        {
            "Model": name,
            "Accuracy": accuracy_score(y_test, pred),
            "Precision (macro)": precision_score(y_test, pred, average="macro"),
            "Recall (macro)": recall_score(y_test, pred, average="macro"),
            "F1 (macro)": f1_score(y_test, pred, average="macro"),
            "High-risk Recall": recall_score(y_test, pred, labels=[2], average="macro"),
            "ROC-AUC (OvR)": roc_auc_score(y_test, proba, multi_class="ovr"),
        }
    )
    fitted[name] = pipe

results = pd.DataFrame(rows).set_index("Model").round(3)
print("\n=== MODEL COMPARISON (test set) ===")
print(results.to_string())

# ---------------------------------------------------------------
# 6. PICK BEST (by macro F1) AND EXPORT
# ---------------------------------------------------------------
best_name = results["F1 (macro)"].idxmax()
best_pipe = fitted[best_name]
print(f"\nBest model: {best_name}")

joblib.dump(best_pipe, "models/student_model.pkl")
results.to_csv("reports/model_comparison.csv")

meta = {
    "best_model": best_name,
    "classes": CLASSES,
    "numeric_features": NUMERIC,
    "categorical_features": CATEGORICAL,
    "metrics": results.loc[best_name].to_dict(),
}
with open("models/model_meta.json", "w") as f:
    json.dump(meta, f, indent=2)

fig, ax = plt.subplots(figsize=(5, 4))
ConfusionMatrixDisplay.from_predictions(
    y_test, best_pipe.predict(X_test), display_labels=CLASSES, cmap="Blues", ax=ax
)
ax.set_title(f"Confusion Matrix - {best_name}")
plt.tight_layout()
plt.savefig("reports/confusion_matrix.png", dpi=150)
print("Saved: models/student_model.pkl, models/model_meta.json, reports/*")

# ---------------------------------------------------------------
# 7. QUICK SANITY CHECK: predict one fake student
# ---------------------------------------------------------------
sample = pd.DataFrame(
    [
        {
            "semester": 2,
            "attendance_pct": 55,
            "internal_marks": 38,
            "lab_score": 45,
            "assignment_delay_rate": 0.55,
            "study_hours_per_week": 4,
            "prior_gpa": 5.2,
            "department": "MCA",
        }
    ]
)
p = best_pipe.predict_proba(sample)[0]
print("\nSanity check (weak student):", {c: round(float(v), 3) for c, v in zip(CLASSES, p)})
