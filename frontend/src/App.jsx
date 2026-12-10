import { Doughnut } from "react-chartjs-2"
import StudentRegistration from "./StudentRegistration"
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js"



ChartJS.register(
  ArcElement,
  Tooltip,
  Legend
)
import Webcam from "react-webcam"
import { useEffect, useRef, useState } from "react"

function App() {

  const webcamRef = useRef(null)
  const requestInFlight = useRef(false)
  const missedFrames = useRef(0)

const [students, setStudents] = useState([])
const [studentsList, setStudentsList] = useState([])
const [engagement, setEngagement] = useState(0)
const [dominantEmotion, setDominantEmotion] = useState("")
const [history, setHistory] = useState([])
const [recognizedStudent, setRecognizedStudent] = useState(null)
const [recognitionMessage, setRecognitionMessage] = useState("")
const [attendance, setAttendance] = useState([])
const [cameraStarted, setCameraStarted] = useState(false)
const [activePage, setActivePage] = useState("dashboard")
const [frameSize, setFrameSize] = useState({
  width: 1280,
  height: 720
})
const detectEmotion = async () => {

  if (!webcamRef.current || requestInFlight.current) return

  const imageSrc = webcamRef.current.getScreenshot()

  if (!imageSrc) return

  // Prevent multiple backend requests at the same time
  if (requestInFlight.current) return

  requestInFlight.current = true

  try {

    const response = await fetch(
      "https://emotion-recognition-backend-n34e.onrender.com/detect-emotion",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          image: imageSrc,
        }),
      }
    )

    if (!response.ok) {
      throw new Error(`Detection request failed: ${response.status}`)
    }

    const data = await response.json()

    console.log(data)

    const detectedStudents = data.students || []
    if (data.frame_width && data.frame_height) {
      setFrameSize({
        width: data.frame_width,
        height: data.frame_height
      })
    }

    // Face detected successfully
    if (detectedStudents.length > 0) {

      missedFrames.current = 0

      setStudents(detectedStudents)
      setEngagement(data.engagement ?? 0)
      setDominantEmotion(data.dominant_emotion || "")

    } else {

      // Face was not detected in this frame
      missedFrames.current += 1

      // Keep previous result for a few missed frames
      if (missedFrames.current >= 6) {

        setStudents([])
        setEngagement(0)
        setDominantEmotion("")

      }

    }

  } catch (error) {

    console.error("Emotion detection error:", error)

  } finally {

    requestInFlight.current = false

  }
}

const recognizeStudent = async () => {

  if (!webcamRef.current) {
    return
  }

  try {

    const image = webcamRef.current.getScreenshot()

    if (!image) {
      return
    }

    const response = await fetch(
      "http://127.0.0.1:8000/recognize-student",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          image: image
        })
      }
    )

    const data = await response.json()

    if (data.student) {

      setRecognizedStudent(data.student)
    
      setRecognitionMessage(
        "Student recognized successfully"
      )
    
      // Mark attendance
      const attendanceResponse = await fetch(
        "http://127.0.0.1:8000/mark-attendance",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            student_id: data.student.id
          })
        }
      )
    
      const attendanceData = await attendanceResponse.json()
    
      if (attendanceData.message) {
        setRecognitionMessage(
          `${data.student.name}: ${attendanceData.message} ✅`
        )
      }
    
    } else {

      setRecognizedStudent(null)

      setRecognitionMessage(
        data.message || "Student not recognized"
      )
    }

  } catch (error) {

    console.error(
      "Recognition error:",
      error
    )

    setRecognitionMessage(
      "Recognition failed"
    )
  }
}
const fetchHistory = async () => {
  try {
    const response = await fetch(
      "https://emotion-recognition-backend-n34e.onrender.com/history"
    )

    if (!response.ok) {
      throw new Error(`History request failed: ${response.status}`)
    }

    const data = await response.json()

    console.log("HISTORY API RESPONSE:", data)

    if (Array.isArray(data)) {
      setHistory(data)
    } else if (Array.isArray(data.history)) {
      setHistory(data.history)
    } else {
      console.error("Unexpected history format:", data)
      setHistory([])
    }
  } catch (error) {
    console.error("History fetch error:", error)
    setHistory([])
  }
}

  const fetchAttendance = async () => {

    try {
  
      const response = await fetch(
        "http://127.0.0.1:8000/attendance"
      )
  
      const data = await response.json()
  
      setAttendance(data)
  
    } catch (error) {
  
      console.error(
        "Attendance fetch error:",
        error
      )
  
    }
  }

const fetchStudents = async () => {
  try {
    const response = await fetch("http://127.0.0.1:8000/students")

    if (!response.ok) {
      throw new Error("Failed to fetch students")
    }

    const data = await response.json()
    setStudentsList(data)
  } catch (error) {
    console.error("Student fetch error:", error)
  }
}


useEffect(() => {
  fetchHistory()
  fetchAttendance()
  fetchStudents()
}, [])
  
  useEffect(() => {
    if (!cameraStarted) return
  
    detectEmotion()
  
    const interval = setInterval(() => {
      detectEmotion()
    }, 3000)
  
    return () => clearInterval(interval)
  }, [cameraStarted])

  const emotionCounts = {}

students.forEach((student) => {
  const emotion = student.emotion

  emotionCounts[emotion] =
    (emotionCounts[emotion] || 0) + 1
})

const totalRecords = history.length

const avgConfidence =
  totalRecords > 0
    ? (
        history.reduce(
          (sum, item) => sum + item.confidence,
          0
        ) / totalRecords
      ).toFixed(1)
    : 0

const avgEngagement =
  totalRecords > 0
    ? (
        history.reduce(
          (sum, item) => sum + item.engagement,
          0
        ) / totalRecords
      ).toFixed(1)
    : 0

const emotionFrequency = {}

history.forEach((item) => {
  emotionFrequency[item.emotion] =
    (emotionFrequency[item.emotion] || 0) + 1
})

const mostCommonEmotion =
  Object.keys(emotionFrequency).length > 0
    ? Object.keys(emotionFrequency).reduce((a, b) =>
        emotionFrequency[a] > emotionFrequency[b] ? a : b
      )
    : "None"

    const chartData = {
      labels: Object.keys(emotionFrequency),
      datasets: [
        {
          data: Object.values(emotionFrequency),
          backgroundColor: [
            "#06b6d4",
            "#3b82f6",
            "#8b5cf6",
            "#ec4899",
            "#f59e0b",
            "#ef4444",
            "#22c55e",
          ],
        },
      ],
    }

    return (
      <div className="min-h-screen text-white bg-slate-950">
    
        {/* Sidebar */}
        <aside className="fixed left-0 top-0 h-screen w-72 bg-slate-900 border-r border-slate-800 p-6 z-50">
    
          {/* Project Name */}
          <div className="mb-10">
            <div className="flex items-center gap-3">
    
              <div className="w-11 h-11 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-2xl">
                🧠
              </div>
    
              <div>
                <h1 className="text-lg font-bold text-cyan-400 leading-tight">
                  Real-Time Emotion
                </h1>
    
                <p className="text-xs text-gray-400">
                  Recognition System
                </p>
              </div>
    
            </div>
    
            <p className="text-xs text-gray-500 mt-3">
              Classroom Mood Analysis
            </p>
          </div>
    
          {/* Navigation */}
          <nav className="space-y-2">
    
            <button
              onClick={() => setActivePage("dashboard")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left ${
                activePage === "dashboard"
                  ? "bg-cyan-500/15 text-cyan-400"
                  : "text-gray-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              🏠
              <span>Dashboard</span>
            </button>
    
            <button
              onClick={() => setActivePage("students")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left ${
                activePage === "students"
                  ? "bg-cyan-500/15 text-cyan-400"
                  : "text-gray-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              👨‍🎓
              <span>Students</span>
            </button>
    
            <button
              onClick={() => setActivePage("attendance")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left ${
                activePage === "attendance"
                  ? "bg-cyan-500/15 text-cyan-400"
                  : "text-gray-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              📋
              <span>Attendance</span>
            </button>
    
            <button
              onClick={() => setActivePage("analytics")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left ${
                activePage === "analytics"
                  ? "bg-cyan-500/15 text-cyan-400"
                  : "text-gray-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              📊
              <span>Analytics</span>
            </button>
    
          </nav>
    
          {/* System Status */}
          <div className="absolute bottom-6 left-6 right-6">
            <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
    
              <div className="flex items-center gap-2">
    
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    cameraStarted
                      ? "bg-green-400 animate-pulse"
                      : "bg-gray-500"
                  }`}
                ></span>
    
                <span className="text-sm text-gray-300">
                  {cameraStarted ? "Camera Active" : "System Ready"}
                </span>
    
              </div>
    
            </div>
          </div>
    
        </aside>
    
        {/* Main Content */}
        <main className="ml-72 min-h-screen">
    
          {/* Top Header */}
          <header className="h-20 border-b border-slate-800 bg-slate-950 flex items-center justify-between px-8">
    
            <div>
              <h2 className="text-xl font-semibold text-white">
                {activePage === "dashboard" && "Dashboard"}
                {activePage === "students" && "Student Management"}
                {activePage === "attendance" && "Attendance"}
                {activePage === "analytics" && "Analytics"}
              </h2>
    
              <p className="text-sm text-gray-500">
                Real-Time Emotion Recognition System for Classroom Mood Analysis
              </p>
            </div>
    
            <div className="flex items-center gap-3">
    
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  cameraStarted
                    ? "bg-green-400 animate-pulse"
                    : "bg-gray-500"
                }`}
              ></span>
    
              <span className="text-sm text-gray-400">
                {cameraStarted ? "Live" : "Ready"}
              </span>
    
            </div>
    
          </header>
    
          <div className="p-6">
             {/* Students Page */}
  {activePage === "students" && (
    <div className="space-y-6">

      <div>
        <h1 className="text-3xl font-bold text-cyan-400">
          Student Management
        </h1>

        <p className="text-gray-400 mt-2">
          Register students for face recognition and attendance.
        </p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-semibold mb-4">
          Register a Student
        </h2>

        <StudentRegistration webcamRef={webcamRef} />
      </div>

<div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
  <div className="flex items-center justify-between mb-4">
    <h2 className="text-xl font-semibold text-white">
      Registered Students
    </h2>

    <button
      onClick={fetchStudents}
      className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-600 text-white"
    >
      Refresh
    </button>
  </div>

  {studentsList.length === 0 ? (
    <p className="text-gray-400">
      No registered students found.
    </p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="text-gray-400 border-b border-slate-700">
            <th className="p-3">Name</th>
            <th className="p-3">Roll Number</th>
            <th className="p-3">Registered On</th>
          </tr>
        </thead>
        <tbody>
          {studentsList.map((student) => (
            <tr key={student.id} className="border-b border-slate-800">
              <td className="p-3">{student.name}</td>
              <td className="p-3">{student.roll_number}</td>
              <td className="p-3">
                {student.created_at
                  ? new Date(student.created_at).toLocaleDateString()
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>


    </div>
  )}

          <div style={{ display: activePage === "dashboard" ? "block" : "none" }}>

      {/* Main Content */}

      <div className="mb-10">

<h1 className="text-5xl font-extrabold bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-500 bg-clip-text text-transparent">
  Real-Time Emotion Recognition
</h1>

<p className="text-gray-300 mt-3 text-lg">
  AI-powered classroom emotion analysis dashboard
</p>

</div>
<div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">

  <div className="bg-slate-800 rounded-2xl p-5 text-center">
    <p className="text-3xl">📊</p>
    <p className="text-gray-400 mt-2">Total Records</p>
    <h2 className="text-3xl font-bold text-cyan-400">
      {totalRecords}
    </h2>
  </div>

  <div className="bg-slate-800 rounded-2xl p-5 text-center">
    <p className="text-3xl">😊</p>
    <p className="text-gray-400 mt-2">Most Common</p>
    <h2 className="text-2xl font-bold text-green-400 capitalize">
      {mostCommonEmotion}
    </h2>
  </div>

  <div className="bg-slate-800 rounded-2xl p-5 text-center">
    <p className="text-3xl">🎯</p>
    <p className="text-gray-400 mt-2">Avg Confidence</p>
    <h2 className="text-3xl font-bold text-yellow-400">
      {avgConfidence}%
    </h2>
  </div>

  <div className="bg-slate-800 rounded-2xl p-5 text-center">
    <p className="text-3xl">❤️</p>
    <p className="text-gray-400 mt-2">Avg Engagement</p>
    <h2 className="text-3xl font-bold text-pink-400">
      {avgEngagement}%
    </h2>
  </div>

</div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

{/* LEFT SIDE */}
<div className="lg:col-span-2">

  <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl transition-all duration-300 hover:scale-[1.02] hover:shadow-cyan-500/20">

    <h2 className="text-2xl font-semibold mb-4">
      Live Camera Feed
    </h2>

    <div className="relative w-full">

    {cameraStarted ? (
  <Webcam
    ref={webcamRef}
    screenshotFormat="image/jpeg"
    audio={false}
    className="rounded-3xl w-full h-[450px] object-cover border-4 border-cyan-400 shadow-2xl shadow-cyan-500/30"
  />
) : (
  <div className="h-[450px] rounded-3xl border-2 border-dashed border-slate-600 bg-slate-950 flex flex-col items-center justify-center">
    <div className="text-6xl mb-4">📷</div>

    <h3 className="text-xl font-semibold text-white">
      Camera is currently off
    </h3>

    <p className="text-gray-400 mt-2">
      Start the camera to begin classroom monitoring
    </p>
  </div>
)}
<div className="flex justify-center gap-4 mt-6">

{!cameraStarted ? (
  <button
    onClick={() => setCameraStarted(true)}
    className="px-8 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-semibold shadow-lg shadow-cyan-500/20 transition-all"
  >
    📷 Start Classroom Camera
  </button>
) : (
  <button
    onClick={() => {
      setCameraStarted(false)
      setStudents([])
      setEngagement(0)
      setDominantEmotion("")
    }}
    className="px-8 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold shadow-lg shadow-red-500/20 transition-all"
  >
    🛑 Stop Camera
  </button>
)}

</div>

  {students.map((student, index) => {

    const box = student.box

    if (!box) return null

    return (

      <div
      key={index}
      className="absolute border-2 border-green-400 rounded-md shadow-lg shadow-green-400/50"
      style={{
        left: `${(box.x / frameSize.width) * 100}%`,
        top: `${(box.y / frameSize.height) * 100}%`,
        width: `${(box.w / frameSize.width) * 100}%`,
        height: `${(box.h / frameSize.height) * 100}%`
      }}
      >

        <div className="absolute -top-8 left-0 bg-green-500 text-white text-xs px-2 py-1 rounded">

          😊 {student.emotion} ({student.confidence}%)

        </div>

      </div>

    )

  })}

</div>
    <div className="grid grid-cols-3 gap-4 mt-6">

      <div className="bg-white/10 backdrop-blur-lg border border-white/10 rounded-3xl p-5 text-center transition-all duration-300 hover:-translate-y-2 hover:shadow-lg hover:shadow-cyan-500/20">
        <p className="text-4xl">👥</p>
        <h3 className="text-gray-400 mt-2">Faces</h3>
        <p className="text-4xl font-bold text-cyan-400">
          {students.length}
        </p>
      </div>

      <div className="bg-slate-800 rounded-2xl p-5 text-center">
        <p className="text-4xl">❤️</p>
        <h3 className="text-gray-400 mt-2">Engagement</h3>
        <p className="text-4xl font-bold text-green-400">
          {engagement}%
        </p>
      </div>

      <div className="bg-slate-800 rounded-2xl p-5 text-center">
        <p className="text-4xl">😊</p>
        <h3 className="text-gray-400 mt-2">Emotion</h3>
        <p className="text-3xl font-bold text-yellow-400 capitalize">
          {dominantEmotion || "None"}
        </p>
      </div>

    </div>

  </div>

</div>

{/* RIGHT SIDE */}

<div className="bg-gray-900 rounded-2xl p-6 shadow-lg">

  <h2 className="text-2xl font-semibold mb-6">
    Emotion Detection
  </h2>

  <div className="space-y-4">

    {students.length > 0 ? (

      students.map((student, index) => (

        <div
          key={index}
          className="bg-gray-800 p-4 rounded-xl"
        >
          <p>👤 Student {index + 1}</p>

          <p className="text-cyan-400 text-2xl font-bold capitalize">
            {student.emotion}
          </p>

          <p className="text-green-400">
            Confidence: {student.confidence}%
          </p>

        </div>

      ))

    ) : (

      <p>No Emotion Detected</p>

    )}

  </div>

</div>
{/* BOTTOM */}

<div className="lg:col-span-3 bg-gray-900 rounded-2xl p-6 shadow-lg">

  <h2 className="text-2xl font-semibold mb-6">
    Emotion Analytics
  </h2>
  {Object.keys(emotionFrequency).length > 0 ? (

<div className="flex items-center justify-center gap-16 py-4">

{/* Doughnut Chart */}
<div className="relative h-72 w-72 flex items-center justify-center">

  <Doughnut
    data={chartData}
    options={{
      responsive: true,
      maintainAspectRatio: false,
      cutout: "70%",
      plugins: {
        legend: {
          display: false,
        },
      },
    }}
  />

  {/* Center Text */}
  <div className="absolute text-center pointer-events-none">
    <p className="text-3xl font-bold text-white">
      {totalRecords}
    </p>

    <p className="text-sm text-gray-400">
      Detections
    </p>
  </div>

</div>


{/* Emotion Breakdown */}
<div className="space-y-4 min-w-[220px]">

  {Object.entries(emotionFrequency).map(
    ([emotion, count]) => {

      const percentage = (
        (count / totalRecords) * 100
      ).toFixed(1)

      return (
        <div
          key={emotion}
          className="flex items-center justify-between gap-8"
        >

          <div className="flex items-center gap-3">

          <div
  className="w-3 h-3 rounded-full"
  style={{
    backgroundColor:
      chartData.datasets[0].backgroundColor[
        Object.keys(emotionFrequency).indexOf(emotion)
      ],
  }}
></div>

            <span className="text-gray-300 capitalize">
              {emotion}
            </span>

          </div>

          <div className="flex items-center gap-3">

            <span className="text-white font-semibold">
              {count}
            </span>

            <span className="text-gray-500 text-sm">
              {percentage}%
            </span>

          </div>

        </div>
      )
    }
  )}

</div>

</div>

  ) : (

    <p className="text-cyan-400">
      Waiting for emotions...
    </p>

  )}

</div>
<StudentRegistration
  webcamRef={webcamRef}
/>
<div className="mt-10 bg-gray-900 rounded-2xl p-6 shadow-lg">

  <h2 className="text-2xl font-semibold mb-6 text-white">
    Attendance
  </h2>

  {attendance.length === 0 ? (

    <p className="text-gray-400">
      No attendance records yet.
    </p>

  ) : (

    <div className="overflow-x-auto">

      <table className="w-full text-white">

        <thead>
          <tr className="border-b border-gray-700">

            <th className="p-3 text-left">
              Name
            </th>

            <th className="p-3 text-left">
              Roll Number
            </th>

            <th className="p-3 text-left">
              Date
            </th>

            <th className="p-3 text-left">
              Status
            </th>

          </tr>
        </thead>

        <tbody>

          {attendance.map((item) => (

            <tr
              key={item.id}
              className="border-b border-gray-800"
            >

              <td className="p-3">
                {item.name}
              </td>

              <td className="p-3">
                {item.roll_number}
              </td>

              <td className="p-3">
                {item.date}
              </td>

              <td className="p-3 text-green-400">
                {item.status}
              </td>

            </tr>

          ))}

        </tbody>

      </table>

    </div>

  )}

</div>

<div className="mt-6 bg-gray-900 rounded-2xl p-6">

  <h2 className="text-xl font-semibold text-white mb-4">
    Face Recognition Test
  </h2>

  <button
    onClick={recognizeStudent}
    className="px-6 py-3 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-semibold"
  >
    Recognize Student
  </button>

  {recognitionMessage && (
    <p className="mt-4 text-cyan-400">
      {recognitionMessage}
    </p>
  )}

  {recognizedStudent && (
    <div className="mt-4 text-white">
      <p>
        Name: <span className="font-semibold">
          {recognizedStudent.name}
        </span>
      </p>

      <p>
        Roll Number: <span className="font-semibold">
          {recognizedStudent.roll_number}
        </span>
      </p>
    </div>
  )}

</div>
{/* HISTORY */}

<div className="lg:col-span-3 bg-gray-900 rounded-2xl p-6 shadow-lg">

  <h2 className="text-2xl font-semibold mb-6">
    Emotion History
  </h2>

  <div className="overflow-x-auto">

    <table className="w-full">

      <thead>
        <tr className="border-b border-gray-700">
          <th className="p-3 text-left">Emotion</th>
          <th className="p-3 text-left">Confidence</th>
          <th className="p-3 text-left">Engagement</th>
          <th className="p-3 text-left">Time</th>
        </tr>
      </thead>

      <tbody>

      {history.slice(0, 10).map((item) => (

          <tr
            key={item.id}
            className="border-b border-gray-800 hover:bg-gray-800"
          >

            <td className="p-3 capitalize">
              😊 {item.emotion}
            </td>

            <td className="p-3">
              {item.confidence}%
            </td>

            <td className="p-3">
              {item.engagement}%
            </td>

            <td className="p-3">
              {new Date(item.timestamp).toLocaleTimeString()}
            </td>

          </tr>

        ))}

      </tbody>

      </table>
      </div>
</div>
</div>
</div>
</div>
</main>
</div>
)
}

export default App