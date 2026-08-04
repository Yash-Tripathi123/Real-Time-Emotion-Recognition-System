# 🎭 Real-Time Emotion Recognition System

An AI-powered classroom emotion analysis system that detects students' facial emotions in real time and provides engagement analytics.

## 🚀 Live Demo

**Live Application:** https://emotion-recognition-frontend.onrender.com/

> Note: The backend is hosted on Render's free tier, so the first request after inactivity may take some time to start.

## 📌 About the Project

The Real-Time Emotion Recognition System is designed to analyze students' facial emotions during classroom sessions.

The system captures webcam frames, detects faces, identifies emotions, calculates an engagement score, and stores emotion records for further analysis.

The goal is to help teachers understand the overall emotional state and engagement level of students during lectures.

## ✨ Features

- 🎥 Real-time webcam-based emotion detection
- 👥 Multiple face detection
- 😊 Detection of emotions such as Happy, Sad, Angry, Neutral, Surprise, Fear, and Disgust
- 🎯 Emotion confidence score
- ❤️ Classroom engagement score
- 📊 Real-time emotion analytics
- 📈 Emotion distribution visualization
- 🗃️ Emotion history storage
- 🌐 Fully deployed web application

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- Chart.js
- React Webcam

### Backend
- Python
- FastAPI
- Uvicorn

### AI / Computer Vision
- FER (Facial Emotion Recognition)
- TensorFlow
- OpenCV

### Database
- SQLite
- SQLAlchemy

### Deployment
- Render

## ⚙️ How It Works

1. The React frontend captures frames from the user's webcam.
2. Frames are converted to Base64 and sent to the FastAPI backend.
3. OpenCV detects faces in the received image.
4. FER analyzes each detected face and predicts its emotion.
5. The backend calculates confidence and classroom engagement.
6. Emotion records are stored in the database.
7. Results are returned to React and displayed on the analytics dashboard.

## 📊 Detected Emotions

- Happy
- Sad
- Angry
- Neutral
- Surprise
- Fear
- Disgust

## 🔮 Future Improvements

- Automatic student attendance using face recognition
- Student registration system
- Lecture-wise attendance records
- Classroom engagement reports
- Teacher dashboard
- Export analytics and attendance reports
- Improved emotion recognition accuracy

## 👨‍💻 Author

**Yash Tripathi**

B.Tech Computer Science & Engineering