from sqlalchemy import Column, Integer, String, Float, DateTime
from datetime import datetime

from database import Base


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