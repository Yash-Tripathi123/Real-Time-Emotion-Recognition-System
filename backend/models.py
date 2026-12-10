from sqlalchemy import Column, Integer, String, Float, DateTime, Date
from datetime import datetime

from database import Base


# --------------------------------
# Emotion History
# --------------------------------

class EmotionLog(Base):
    __tablename__ = "emotion_logs"

    id = Column(Integer, primary_key=True, index=True)

    emotion = Column(String, nullable=False)

    confidence = Column(Float, nullable=False)

    engagement = Column(Float, nullable=False)

    timestamp = Column(
        DateTime,
        default=datetime.utcnow
    )


# --------------------------------
# Students
# --------------------------------

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String, nullable=False)

    roll_number = Column(
        String,
        unique=True,
        nullable=False
    )

    face_embedding = Column(
        String,
        nullable=False
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )


# --------------------------------
# Attendance
# --------------------------------

class Attendance(Base):
    __tablename__ = "attendance"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        nullable=False
    )

    date = Column(
        Date,
        nullable=False
    )

    time = Column(
        DateTime,
        default=datetime.utcnow
    )

    status = Column(
        String,
        default="Present"
    )