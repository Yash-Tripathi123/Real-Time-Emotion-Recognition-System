from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fer import FER
from insightface.app import FaceAnalysis
import cv2
import base64
import numpy as np
from datetime import datetime

from database import engine, SessionLocal
from models import Base, EmotionLog, Student, Attendance

app = FastAPI()

Base.metadata.create_all(bind=engine)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Emotion detector
detector = FER(mtcnn=True)
# Face recognition model
face_app = FaceAnalysis(name="buffalo_l")
face_app.prepare(ctx_id=-1)


@app.get("/")
def home():
    return {
        "message": "Emotion API Running 🚀"
    }
@app.post("/register-student")
async def register_student(data: dict):

    db = SessionLocal()

    try:
        # Get student details
        name = data["name"]
        roll_number = data["roll_number"]
        image_data = data["image"]

        # Remove Base64 header
        image_data = image_data.split(",")[1]

        # Decode image
        image_bytes = base64.b64decode(image_data)

        np_arr = np.frombuffer(
            image_bytes,
            np.uint8
        )

        frame = cv2.imdecode(
            np_arr,
            cv2.IMREAD_COLOR
        )

        if frame is None:
            return {
                "error": "Invalid image"
            }

        # Convert BGR to RGB
        rgb_frame = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2RGB
        )

        # Detect faces
        faces = face_app.get(rgb_frame)

        # We need exactly one face for registration
        if len(faces) == 0:
            return {
                "error": "No face detected"
            }

        if len(faces) > 1:
            return {
                "error": "Multiple faces detected. Please register one person at a time."
            }

        # Get face embedding
        embedding = faces[0].embedding

        # Convert NumPy array to list
        embedding_list = embedding.tolist()

        # Check duplicate roll number
        existing_student = (
            db.query(Student)
            .filter(Student.roll_number == roll_number)
            .first()
        )

        if existing_student:
            return {
                "error": "Roll number already registered"
            }

        # Create student
        student = Student(
            name=name,
            roll_number=roll_number,
            face_embedding=str(embedding_list)
        )

        db.add(student)
        db.commit()
        db.refresh(student)

        return {
            "message": "Student registered successfully",
            "student": {
                "id": student.id,
                "name": student.name,
                "roll_number": student.roll_number
            }
        }

    except Exception as e:

        db.rollback()

        print("REGISTRATION ERROR:", str(e))

        return {
            "error": str(e)
        }

    finally:
        db.close()


@app.post("/detect-emotion")
async def detect_emotion(data: dict):

    db = SessionLocal()

    try:

        # Get image from frontend
        image_data = data["image"]

        # Remove Base64 header
        image_data = image_data.split(",")[1]

        # Decode image
        image_bytes = base64.b64decode(image_data)

        np_arr = np.frombuffer(
            image_bytes,
            np.uint8
        )

        frame = cv2.imdecode(
            np_arr,
            cv2.IMREAD_COLOR
        )

        if frame is None:
            return {
                "error": "Invalid image",
                "students": [],
                "total_faces": 0,
                "engagement": 0
            }

        # Convert to grayscale
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        emotions = detector.detect_emotions(rgb_frame)

        print("Faces detected:", len(emotions))

        students = []

        # Emotion score mapping
        emotion_scores_map = {
            "happy": 100,
            "surprise": 80,
            "neutral": 70,
            "sad": 40,
            "angry": 20,
            "fear": 20,
            "disgust": 10
        }

        total_score = 0

        # Process each detected face
        for emotion_data in emotions:

            x, y, w, h = emotion_data["box"]

            emotion_scores = emotion_data["emotions"]

            dominant_emotion = max(
                emotion_scores,
                key=emotion_scores.get
            )

            confidence = round(
                emotion_scores[dominant_emotion] * 100,
                2
            )

            students.append({
                "emotion": dominant_emotion,
                "confidence": confidence,
                "box": {
                    "x": int(x),
                    "y": int(y),
                    "w": int(w),
                    "h": int(h)
                },
                "scores": emotion_scores
            })

            log = EmotionLog(
                confidence=confidence,
                emotion=dominant_emotion,
                engagement=emotion_scores_map.get(
                    dominant_emotion.lower(),
                    50
                )
            )

            db.add(log)

            total_score += emotion_scores_map.get(
                dominant_emotion.lower(),
                50
            )
        # Calculate Engagement Score
        engagement = 0
        overall_dominant_emotion = "None"

        if students:
            engagement = round(
                total_score / len(students),
                2
            )
    

            emotion_count = {}

            for student in students:
                emotion = student["emotion"]
                emotion_count[emotion] = emotion_count.get(emotion, 0) + 1

            overall_dominant_emotion = max(
                emotion_count,
                key=emotion_count.get
            )
        db.commit()

        return {
    "students": students,
    "total_faces": len(students),
    "engagement": engagement,
    "dominant_emotion": overall_dominant_emotion,
    "frame_width": int(frame.shape[1]),
    "frame_height": int(frame.shape[0])
    }

    except Exception as e:

        db.rollback()

        print("ERROR:", str(e))

        return {
            "error": str(e),
            "students": [],
            "total_faces": 0,
            "engagement": 0
        }
        
    finally:
        db.close()


@app.get("/history")
def get_history():
    db = SessionLocal()

    try:
        logs = (
            db.query(EmotionLog)
            .order_by(EmotionLog.timestamp.desc())
            .limit(50)
            .all()
        )

        history = []

        for log in logs:
            history.append({
                "id": log.id,
                "emotion": log.emotion,
                "confidence": log.confidence,
                "engagement": log.engagement,
                "timestamp": log.timestamp
            })

        return history

    finally:
        db.close()  
          
@app.post("/mark-attendance")
async def mark_attendance(data: dict):

    db = SessionLocal()

    try:
        student_id = data["student_id"]

        student = (
            db.query(Student)
            .filter(Student.id == student_id)
            .first()
        )

        if not student:
            return {
                "error": "Student not found"
            }

        today = datetime.utcnow().date()

        existing_attendance = (
            db.query(Attendance)
            .filter(
                Attendance.student_id == student_id,
                Attendance.date == today
            )
            .first()
        )

        if existing_attendance:
            return {
                "message": "Attendance already marked",
                "student": {
                    "id": student.id,
                    "name": student.name,
                    "roll_number": student.roll_number
                }
            }

        attendance = Attendance(
            student_id=student.id,
            date=today,
            status="Present"
        )

        db.add(attendance)
        db.commit()
        db.refresh(attendance)

        return {
            "message": "Attendance marked successfully",
            "student": {
                "id": student.id,
                "name": student.name,
                "roll_number": student.roll_number
            },
            "attendance": {
                "date": str(attendance.date),
                "status": attendance.status
            }
        }

    except Exception as e:
        db.rollback()
        print("ATTENDANCE ERROR:", str(e))

        return {
            "error": str(e)
        }

    finally:
        db.close()
        
@app.get("/attendance")
def get_attendance():

    db = SessionLocal()

    try:

        records = (
            db.query(Attendance, Student)
            .join(
                Student,
                Attendance.student_id == Student.id
            )
            .order_by(Attendance.time.desc())
            .all()
        )

        attendance = []

        for record, student in records:

            attendance.append({
                "id": record.id,
                "student_id": student.id,
                "name": student.name,
                "roll_number": student.roll_number,
                "date": str(record.date),
                "time": record.time,
                "status": record.status
            })

        return attendance

    finally:
        db.close()
        
@app.post("/recognize-student")
async def recognize_student(data: dict):

    db = SessionLocal()

    try:
        image_data = data["image"]

        # Remove Base64 header
        image_data = image_data.split(",")[1]

        # Decode image
        image_bytes = base64.b64decode(image_data)

        np_arr = np.frombuffer(
            image_bytes,
            np.uint8
        )

        frame = cv2.imdecode(
            np_arr,
            cv2.IMREAD_COLOR
        )

        if frame is None:
            return {
                "error": "Invalid image"
            }

        # Convert image to RGB
        rgb_frame = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2RGB
        )

        # Detect faces
        faces = face_app.get(rgb_frame)

        if len(faces) == 0:
            return {
                "message": "No face detected",
                "student": None
            }

        if len(faces) > 1:
            return {
                "message": "Multiple faces detected",
                "student": None
            }

        # Get live face embedding
        live_embedding = faces[0].embedding

        students = db.query(Student).all()

        if not students:
            return {
                "message": "No students registered",
                "student": None
            }

        best_student = None
        best_similarity = -1

        for student in students:

            stored_embedding = np.array(
                eval(student.face_embedding)
            )

            similarity = np.dot(
                live_embedding,
                stored_embedding
            ) / (
                np.linalg.norm(live_embedding)
                * np.linalg.norm(stored_embedding)
            )

            if similarity > best_similarity:
                best_similarity = similarity
                best_student = student

        # Recognition threshold
        threshold = 0.45

        if best_student is None or best_similarity < threshold:
            return {
                "message": "Unknown student",
                "student": None,
                "similarity": round(float(best_similarity), 4)
            }

        return {
            "message": "Student recognized",
            "student": {
                "id": best_student.id,
                "name": best_student.name,
                "roll_number": best_student.roll_number
            },
            "similarity": round(float(best_similarity), 4)
        }

    except Exception as e:

        print("RECOGNITION ERROR:", str(e))

        return {
            "error": str(e),
            "student": None
        }

    finally:
        db.close()
        
@app.get("/students")
def get_students():
    db = SessionLocal()
    try:
        students = db.query(Student).order_by(Student.id.desc()).all()

        return [
            {
                "id": student.id,
                "name": student.name,
                "roll_number": student.roll_number,
                "created_at": str(student.created_at)
            }
            for student in students
        ]
    finally:
        db.close()