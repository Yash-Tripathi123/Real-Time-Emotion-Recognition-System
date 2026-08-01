from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fer import FER
import cv2
import base64
import numpy as np

from database import engine, SessionLocal
from models import Base, EmotionLog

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
detector = FER(mtcnn=False)

# Face detector
face_cascade = cv2.CascadeClassifier(
    cv2.data.haarcascades +
    "haarcascade_frontalface_default.xml"
)


@app.get("/")
def home():
    return {
        "message": "Emotion API Running 🚀"
    }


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
        gray = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2GRAY
        )

        # Detect faces
        faces = face_cascade.detectMultiScale(
            gray,
            scaleFactor=1.1,
            minNeighbors=4,
            minSize=(40, 40)
        )

        print("Faces detected:", len(faces))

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
        for (x, y, w, h) in faces:

            face = frame[y:y+h, x:x+w]

            if face.size == 0:
                continue

            # Convert BGR to RGB
            rgb_face = cv2.cvtColor(
                face,
                cv2.COLOR_BGR2RGB
            )

            emotions = detector.detect_emotions(
                rgb_face
            )

            if emotions:

                emotion_scores = emotions[0]["emotions"]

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
            "dominant_emotion": overall_dominant_emotion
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

    