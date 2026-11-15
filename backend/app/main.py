
from fastapi import UploadFile, File, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path
from fastapi.responses import FileResponse
from datetime import datetime
import pandas as pd
import joblib
import csv
import io
import uuid
import os
import psycopg
from psycopg.rows import dict_row


# ---------------- PATHS AND CONFIGURATION ----------------

BASE_DIR = Path(__file__).resolve().parent.parent.parent
MODEL_PATH = BASE_DIR / "models" / "student_model.pkl"

UPLOAD_DIR = BASE_DIR / "backend" / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is missing")

model = joblib.load(MODEL_PATH)


# ---------------- FASTAPI APP ----------------

app = FastAPI(title="Student Risk Predictor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------- DATABASE CONNECTION ----------------

def get_connection():
    return psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row
    )


# ---------------- CREATE STUDENTS TABLE ----------------

def create_table():

    with get_connection() as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS students (
                id BIGSERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                department TEXT NOT NULL,
                semester INTEGER NOT NULL,
                attendance DOUBLE PRECISION NOT NULL,
                marks DOUBLE PRECISION NOT NULL,
                lab_score DOUBLE PRECISION,
                assignment_delay_rate DOUBLE PRECISION,
                study_hours_per_week DOUBLE PRECISION,
                prior_gpa DOUBLE PRECISION,
                predicted_risk TEXT,
                confidence DOUBLE PRECISION,
                intervention_status TEXT DEFAULT 'Pending'
            )
        """)

        new_columns = {
            "lab_score": "DOUBLE PRECISION",
            "assignment_delay_rate": "DOUBLE PRECISION",
            "study_hours_per_week": "DOUBLE PRECISION",
            "prior_gpa": "DOUBLE PRECISION",
            "predicted_risk": "TEXT",
            "confidence": "DOUBLE PRECISION",
            "intervention_status": "TEXT DEFAULT 'Pending'"
        }

        for column, data_type in new_columns.items():
            conn.execute(
                f"""
                ALTER TABLE students
                ADD COLUMN IF NOT EXISTS {column} {data_type}
                """
            )


create_table()


# ---------------- STUDENT DATA MODELS ----------------

class StudentData(BaseModel):
    semester: int
    department: str
    attendance_pct: float
    internal_marks: float
    lab_score: float
    assignment_delay_rate: float
    study_hours_per_week: float
    prior_gpa: float


class StudentRecord(BaseModel):
    name: str
    department: str
    semester: int
    attendance: float
    marks: float
    lab_score: float
    assignment_delay_rate: float
    study_hours_per_week: float
    prior_gpa: float


class InterventionStatusUpdate(BaseModel):
    status: str


# ---------------- CREATE UPLOADS TABLE ----------------

def create_uploads_table():

    with get_connection() as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS uploaded_files (
                id BIGSERIAL PRIMARY KEY,
                original_filename TEXT NOT NULL,
                stored_filename TEXT NOT NULL,
                uploaded_at TEXT NOT NULL,
                students_added INTEGER NOT NULL
            )
        """)


create_uploads_table()


# ---------------- ML PREDICTION FUNCTION ----------------

def calculate_prediction(student_data):

    data = pd.DataFrame([{
        "semester": student_data["semester"],
        "department": student_data["department"],
        "attendance_pct": student_data["attendance"],
        "internal_marks": student_data["marks"],
        "lab_score": student_data["lab_score"],
        "assignment_delay_rate": student_data["assignment_delay_rate"],
        "study_hours_per_week": student_data["study_hours_per_week"],
        "prior_gpa": student_data["prior_gpa"]
    }])

    prediction = int(model.predict(data)[0])

    risk_labels = {
        0: "Low",
        1: "Medium",
        2: "High"
    }

    probabilities = model.predict_proba(data)[0]
    confidence = float(max(probabilities)) * 100

    return risk_labels[prediction], round(confidence, 2)


# ---------------- HOME AND HEALTH ----------------

@app.get("/")
def home():
    return {
        "message": "Student Risk Predictor API is running!"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model": "XGBoost"
    }


# ---------------- PREDICT RISK ----------------

@app.post("/predict")
def predict_risk(student: StudentData):

    student_data = {
        "semester": student.semester,
        "department": student.department,
        "attendance": student.attendance_pct,
        "marks": student.internal_marks,
        "lab_score": student.lab_score,
        "assignment_delay_rate": student.assignment_delay_rate,
        "study_hours_per_week": student.study_hours_per_week,
        "prior_gpa": student.prior_gpa
    }

    risk, confidence = calculate_prediction(student_data)

    if risk == "Low":

        recommendations = [
            "Maintain your current study routine.",
            "Continue submitting assignments on time.",
            "Keep maintaining good attendance."
        ]

    elif risk == "Medium":

        recommendations = [
            "Improve your class attendance.",
            "Submit assignments before deadlines.",
            "Increase your weekly study hours.",
            "Focus on improving internal marks."
        ]

    else:

        recommendations = [
            "Arrange academic counselling sessions.",
            "Improve attendance through regular classes.",
            "Create a structured daily study schedule.",
            "Monitor academic progress regularly."
        ]

    return {
        "predicted_risk": risk,
        "confidence": confidence,
        "recommendations": recommendations
    }


# ---------------- GET ALL STUDENTS ----------------

@app.get("/students")
def get_students():

    with get_connection() as conn:

        students = conn.execute(
            "SELECT * FROM students ORDER BY id DESC"
        ).fetchall()

    return students


# ---------------- ADD STUDENT ----------------

@app.post("/students")
def add_student(student: StudentRecord):

    student_data = student.model_dump()

    risk, confidence = calculate_prediction(student_data)

    with get_connection() as conn:

        cursor = conn.execute("""
            INSERT INTO students (
                name, department, semester, attendance, marks,
                lab_score, assignment_delay_rate,
                study_hours_per_week, prior_gpa,
                predicted_risk, confidence
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id
        """, (
            student.name,
            student.department,
            student.semester,
            student.attendance,
            student.marks,
            student.lab_score,
            student.assignment_delay_rate,
            student.study_hours_per_week,
            student.prior_gpa,
            risk,
            confidence
        ))

        student_id = cursor.fetchone()["id"]

    return {
        "message": "Student added successfully",
        "id": student_id,
        "predicted_risk": risk,
        "confidence": confidence
    }


# ---------------- UPDATE STUDENT ----------------

@app.put("/students/{student_id}")
def update_student(student_id: int, student: StudentRecord):

    if not student.name.strip():
        raise HTTPException(status_code=400, detail="Student name is required")

    if not student.department.strip():
        raise HTTPException(status_code=400, detail="Department is required")

    if not 1 <= student.semester <= 8:
        raise HTTPException(status_code=400, detail="Semester must be between 1 and 8")

    if not 0 <= student.attendance <= 100:
        raise HTTPException(status_code=400, detail="Attendance must be between 0 and 100")

    if not 0 <= student.marks <= 100:
        raise HTTPException(status_code=400, detail="Marks must be between 0 and 100")

    if not 0 <= student.lab_score <= 100:
        raise HTTPException(status_code=400, detail="Lab score must be between 0 and 100")

    if not 0 <= student.assignment_delay_rate <= 100:
        raise HTTPException(status_code=400, detail="Assignment delay rate must be between 0 and 100")

    if not 0 <= student.study_hours_per_week <= 168:
        raise HTTPException(status_code=400, detail="Study hours must be between 0 and 168")

    if not 0 <= student.prior_gpa <= 10:
        raise HTTPException(status_code=400, detail="GPA must be between 0 and 10")

    student_data = student.model_dump()

    risk, confidence = calculate_prediction(student_data)

    with get_connection() as conn:

        existing = conn.execute(
            "SELECT id FROM students WHERE id = %s",
            (student_id,)
        ).fetchone()

        if existing is None:
            raise HTTPException(status_code=404, detail="Student not found")

        conn.execute("""
            UPDATE students
            SET name = %s,
                department = %s,
                semester = %s,
                attendance = %s,
                marks = %s,
                lab_score = %s,
                assignment_delay_rate = %s,
                study_hours_per_week = %s,
                prior_gpa = %s,
                predicted_risk = %s,
                confidence = %s
            WHERE id = %s
        """, (
            student.name,
            student.department,
            student.semester,
            student.attendance,
            student.marks,
            student.lab_score,
            student.assignment_delay_rate,
            student.study_hours_per_week,
            student.prior_gpa,
            risk,
            confidence,
            student_id
        ))

    return {
        "message": "Student updated successfully",
        "id": student_id,
        "predicted_risk": risk,
        "confidence": confidence
    }


# ---------------- UPLOAD CSV ----------------

@app.post("/upload-csv")
async def upload_csv(file: UploadFile = File(...)):

    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a CSV file")

    contents = await file.read()

    if not contents:
        raise HTTPException(status_code=400, detail="CSV file is empty")

    try:

        decoded = contents.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(decoded))

        required_columns = {
            "department", "semester",
            "attendance_pct", "internal_marks", "lab_score",
            "assignment_delay_rate", "study_hours_per_week",
            "prior_gpa"
        }

        headers = [
            h.strip() for h in (reader.fieldnames or [])
        ]

        if not headers:
            raise HTTPException(
                status_code=400,
                detail="CSV has no column headings"
            )

        if not required_columns.issubset(set(headers)):
            missing = required_columns - set(headers)

            raise HTTPException(
                status_code=400,
                detail=f"Missing columns: {', '.join(sorted(missing))}"
            )

        if "name" not in headers and "student_id" not in headers:
            raise HTTPException(
                status_code=400,
                detail="CSV must contain either name or student_id column"
            )

        rows = list(reader)

        if not rows:
            raise HTTPException(
                status_code=400,
                detail="CSV contains no student records"
            )

        validated_rows = []
        errors = []
        seen_students = set()
        seen_ids = set()

        for row_number, row in enumerate(rows, start=2):

            try:

                # Remove accidental spaces from CSV headings
                row = {
                    key.strip(): value
                    for key, value in row.items()
                    if key is not None
                }

                name = (row.get("name") or "").strip()
                student_id = (row.get("student_id") or "").strip()
                department = (row.get("department") or "").strip()

                if not name and not student_id:
                    raise ValueError("Student name or ID is missing")

                if not department:
                    raise ValueError("Department is missing")

                semester = int(row["semester"])
                attendance = float(row["attendance_pct"])
                marks = float(row["internal_marks"])
                lab_score = float(row["lab_score"])
                delay_rate = float(row["assignment_delay_rate"])
                study_hours = float(row["study_hours_per_week"])
                prior_gpa = float(row["prior_gpa"])

                if semester < 1 or semester > 8:
                    raise ValueError("Semester must be between 1 and 8")

                if not 0 <= attendance <= 100:
                    raise ValueError("Attendance must be between 0 and 100")

                if not 0 <= marks <= 100:
                    raise ValueError("Internal marks must be between 0 and 100")

                if not 0 <= lab_score <= 100:
                    raise ValueError("Lab score must be between 0 and 100")

                if not 0 <= delay_rate <= 100:
                    raise ValueError("Assignment delay rate must be between 0 and 100")

                if not 0 <= study_hours <= 168:
                    raise ValueError("Study hours must be between 0 and 168")

                if not 0 <= prior_gpa <= 10:
                    raise ValueError("GPA must be between 0 and 10")

                # Duplicate checks within CSV

                if student_id:

                    duplicate_key = ("id", student_id.lower())

                    if duplicate_key in seen_ids:
                        raise ValueError("Duplicate student ID in CSV")

                    seen_ids.add(duplicate_key)

                else:

                    duplicate_key = (
                        "name",
                        name.lower(),
                        department.lower(),
                        semester
                    )

                if duplicate_key in seen_students:
                    raise ValueError("Duplicate student record in CSV")

                seen_students.add(duplicate_key)

                # Check existing database records

                with get_connection() as conn:

                    if student_id:

                        existing = conn.execute("""
                            SELECT id FROM students
                            WHERE name = %s
                        """, (f"Student {student_id}",)).fetchone()

                    else:

                        existing = conn.execute("""
                            SELECT id FROM students
                            WHERE LOWER(name) = %s
                            AND LOWER(department) = %s
                            AND semester = %s
                        """, (
                            name.lower(),
                            department.lower(),
                            semester
                        )).fetchone()

                if existing:
                    raise ValueError("Student already exists in database")

                validated_rows.append({
                    "name": name or f"Student {student_id}",
                    "department": department,
                    "semester": semester,
                    "attendance": attendance,
                    "marks": marks,
                    "lab_score": lab_score,
                    "delay_rate": delay_rate,
                    "study_hours": study_hours,
                    "prior_gpa": prior_gpa
                })

            except (ValueError, TypeError, KeyError) as e:

                errors.append(
                    f"Row {row_number}: {str(e)}"
                )

        if errors:

            raise HTTPException(
                status_code=400,
                detail={
                    "message": "CSV validation failed",
                    "errors": errors[:10],
                    "total_errors": len(errors)
                }
            )

        # Insert all validated records

        with get_connection() as conn:

            for student in validated_rows:

                student_data = {
                    "semester": student["semester"],
                    "department": student["department"],
                    "attendance": student["attendance"],
                    "marks": student["marks"],
                    "lab_score": student["lab_score"],
                    "assignment_delay_rate": student["delay_rate"],
                    "study_hours_per_week": student["study_hours"],
                    "prior_gpa": student["prior_gpa"]
                }

                prediction, confidence = calculate_prediction(student_data)

                conn.execute("""
                    INSERT INTO students
                    (
                        name, department, semester, attendance, marks,
                        lab_score, assignment_delay_rate,
                        study_hours_per_week, prior_gpa,
                        predicted_risk, confidence
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """, (
                    student["name"],
                    student["department"],
                    student["semester"],
                    student["attendance"],
                    student["marks"],
                    student["lab_score"],
                    student["delay_rate"],
                    student["study_hours"],
                    student["prior_gpa"],
                    prediction,
                    confidence
                ))

        # Save original CSV file

        stored_filename = f"{uuid.uuid4().hex}.csv"
        file_path = UPLOAD_DIR / stored_filename
        file_path.write_bytes(contents)

        # Save upload history

        with get_connection() as conn:

            conn.execute("""
                INSERT INTO uploaded_files
                (original_filename, stored_filename, uploaded_at, students_added)
                VALUES (%s, %s, %s, %s)
            """, (
                file.filename,
                stored_filename,
                datetime.now().strftime("%d %b %Y, %I:%M %p"),
                len(validated_rows)
            ))

        return {
            "message": "CSV uploaded successfully",
            "students_added": len(validated_rows)
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# ---------------- GET UPLOADED FILES ----------------

@app.get("/uploaded-files")
def get_uploaded_files():

    with get_connection() as conn:

        files = conn.execute("""
            SELECT id, original_filename, uploaded_at, students_added
            FROM uploaded_files
            ORDER BY id DESC
        """).fetchall()

    return files


# ---------------- DOWNLOAD UPLOADED FILE ----------------

@app.get("/uploaded-files/{file_id}/download")
def download_uploaded_file(file_id: int):

    with get_connection() as conn:

        file = conn.execute("""
            SELECT original_filename, stored_filename
            FROM uploaded_files
            WHERE id = %s
        """, (file_id,)).fetchone()

    if file is None:
        raise HTTPException(status_code=404, detail="File not found")

    file_path = UPLOAD_DIR / file["stored_filename"]

    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Uploaded file does not exist"
        )

    return FileResponse(
        path=file_path,
        filename=file["original_filename"],
        media_type="text/csv"
    )


# ---------------- STUDENT RECOMMENDATIONS ----------------

@app.get("/students/{student_id}/recommendations")
def get_recommendations(student_id: int):

    with get_connection() as conn:

        student = conn.execute(
            "SELECT * FROM students WHERE id = %s",
            (student_id,)
        ).fetchone()

    if student is None:
        return {"error": "Student not found"}

    recommendations = []

    if student["attendance"] < 75:
        recommendations.append(
            "Improve attendance by attending classes regularly."
        )

    if student["marks"] < 50:
        recommendations.append(
            "Attend extra practice sessions to improve academic performance."
        )

    if student["lab_score"] is not None and student["lab_score"] < 50:
        recommendations.append(
            "Spend more time on practical and laboratory exercises."
        )

    if (
        student["assignment_delay_rate"] is not None
        and student["assignment_delay_rate"] > 25
    ):
        recommendations.append(
            "Follow a structured assignment submission schedule."
        )

    if (
        student["study_hours_per_week"] is not None
        and student["study_hours_per_week"] < 10
    ):
        recommendations.append(
            "Increase weekly study hours and maintain a consistent routine."
        )

    if student["prior_gpa"] is not None and student["prior_gpa"] < 6:
        recommendations.append(
            "Focus on strengthening fundamental concepts from previous semesters."
        )

    if not recommendations:
        recommendations.append(
            "Maintain current academic performance and continue regular revision."
        )

    return {
        "student_name": student["name"],
        "risk_level": student["predicted_risk"],
        "recommendations": recommendations
    }


# ---------------- ASSESS UNASSESSED STUDENTS ----------------

@app.post("/assess-unassessed")
def assess_unassessed():

    count = 0

    with get_connection() as conn:

        students = conn.execute("""
            SELECT id, department, semester, attendance, marks,
                   lab_score, assignment_delay_rate,
                   study_hours_per_week, prior_gpa
            FROM students
            WHERE predicted_risk IS NULL OR predicted_risk = ''
        """).fetchall()

        for student in students:

            student_data = {
                "semester": student["semester"],
                "department": student["department"],
                "attendance": student["attendance"],
                "marks": student["marks"],
                "lab_score": student["lab_score"],
                "assignment_delay_rate": student["assignment_delay_rate"],
                "study_hours_per_week": student["study_hours_per_week"],
                "prior_gpa": student["prior_gpa"]
            }

            prediction, confidence = calculate_prediction(student_data)

            conn.execute("""
                UPDATE students
                SET predicted_risk = %s,
                    confidence = %s
                WHERE id = %s
            """, (
                prediction,
                confidence,
                student["id"]
            ))

            count += 1

    return {
        "message": "Existing students assessed successfully",
        "students_assessed": count
    }


# ---------------- DELETE STUDENT ----------------

@app.delete("/students/{student_id}")
def delete_student(student_id: int):

    with get_connection() as conn:

        cursor = conn.execute(
            "DELETE FROM students WHERE id = %s",
            (student_id,)
        )

        deleted = cursor.rowcount

    if deleted == 0:
        return {"error": "Student not found"}

    return {
        "message": "Student deleted successfully",
        "id": student_id
    }


# ---------------- UPDATE INTERVENTION STATUS ----------------

@app.put("/students/{student_id}/intervention-status")
def update_intervention_status(
    student_id: int,
    data: InterventionStatusUpdate
):

    allowed_statuses = [
        "Pending",
        "In Progress",
        "Completed"
    ]

    if data.status not in allowed_statuses:
        return {"error": "Invalid intervention status"}

    with get_connection() as conn:

        cursor = conn.execute("""
            UPDATE students
            SET intervention_status = %s
            WHERE id = %s
        """, (
            data.status,
            student_id
        ))

        updated = cursor.rowcount

    if updated == 0:
        return {"error": "Student not found"}

    return {
        "message": "Intervention status updated successfully",
        "status": data.status
    }
