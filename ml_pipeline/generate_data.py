"""
generate_data.py
Generates a synthetic student-performance dataset for the
Student Academic Performance & Early Intervention Predictor.

Run:  python generate_data.py
Output: data/students.csv
"""
import numpy as np
import pandas as pd

SEED = 42
N = 1500
rng = np.random.default_rng(SEED)

# ---------------------------------------------------------------
# 1. Hidden "diligence" factor: a student who is diligent tends to
#    have good attendance, marks, low delays, etc. This creates
#    realistic correlation between features (instead of pure noise).
# ---------------------------------------------------------------
diligence = rng.normal(0, 1, N)


def clip(x, lo, hi):
    return np.clip(x, lo, hi)


attendance = clip(76 + 12 * diligence + rng.normal(0, 7, N), 30, 100)
internal_marks = clip(62 + 14 * diligence + rng.normal(0, 8, N), 5, 100)
lab_score = clip(66 + 12 * diligence + rng.normal(0, 9, N), 5, 100)
assignment_delay_rate = clip(0.22 - 0.09 * diligence + rng.normal(0, 0.08, N), 0, 1)
study_hours = clip(11 + 3.5 * diligence + rng.normal(0, 3, N), 0, 40)
prior_gpa = clip(6.9 + 1.0 * diligence + rng.normal(0, 0.6, N), 3.0, 10.0)

# ---------------------------------------------------------------
# 2. Categorical context columns
# ---------------------------------------------------------------
departments = rng.choice(
    ["MCA", "BCA", "B.Tech CSE", "B.Tech IT"], size=N, p=[0.4, 0.2, 0.25, 0.15]
)
semester = rng.integers(1, 5, N)

# ---------------------------------------------------------------
# 3. Risk score (higher = more at risk), then convert to labels.
#    Noise is added so that labels are NOT a perfect formula --
#    real data is never perfectly predictable.
# ---------------------------------------------------------------
risk_score = (
    0.30 * (100 - attendance)
    + 0.30 * (100 - internal_marks)
    + 0.10 * (100 - lab_score)
    + 40.0 * assignment_delay_rate
    + 0.40 * (20 - study_hours)
    + 3.0 * (10 - prior_gpa)
    + rng.normal(0, 4, N)
)

# Quantile thresholds -> roughly 55% Low, 28% Medium, 17% High
low_cut, high_cut = np.quantile(risk_score, [0.55, 0.83])
risk_level = np.where(
    risk_score < low_cut, "Low", np.where(risk_score < high_cut, "Medium", "High")
)

df = pd.DataFrame(
    {
        "student_id": [f"STU{str(i + 1).zfill(4)}" for i in range(N)],
        "department": departments,
        "semester": semester,
        "attendance_pct": attendance.round(1),
        "internal_marks": internal_marks.round(1),
        "lab_score": lab_score.round(1),
        "assignment_delay_rate": assignment_delay_rate.round(3),
        "study_hours_per_week": study_hours.round(1),
        "prior_gpa": prior_gpa.round(2),
        "risk_level": risk_level,
    }
)

# ---------------------------------------------------------------
# 4. Introduce a few missing values and duplicates on purpose, so
#    your cleaning step (Phase 2.1) has real work to do.
# ---------------------------------------------------------------
for col in ["attendance_pct", "lab_score", "study_hours_per_week"]:
    idx = rng.choice(N, size=int(0.02 * N), replace=False)
    df.loc[idx, col] = np.nan

dupes = df.sample(10, random_state=SEED)
df = pd.concat([df, dupes], ignore_index=True)

df.to_csv("data/students.csv", index=False)
print(f"Saved data/students.csv  ->  {df.shape[0]} rows, {df.shape[1]} columns")
print("\nClass distribution:")
print(df["risk_level"].value_counts(normalize=True).round(3))
