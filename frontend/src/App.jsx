import { Pie } from "react-chartjs-2"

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
const [engagement, setEngagement] = useState(0)
const [dominantEmotion, setDominantEmotion] = useState("")
const [history, setHistory] = useState([])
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
  const fetchHistory = async () => {
    try {
      const response = await fetch(
        "https://emotion-recognition-backend-n34e.onrender.com/history"
      )
  
      const data = await response.json()
  
      setHistory(data)
  
    } catch (error) {
      console.error(error)
    }
  }

  useEffect(() => {

    // Run once when the page loads
    detectEmotion()
    fetchHistory()
  
    const interval = setInterval(() => {
  
      detectEmotion()
      fetchHistory()
  
    }, 3000)
  
    return () => clearInterval(interval)
  
  }, [])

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
  labels: Object.keys(emotionCounts),
  datasets: [
    {
      data: Object.values(emotionCounts),
      backgroundColor: [
        "#06b6d4",
        "#3b82f6",
        "#8b5cf6",
        "#ec4899",
        "#f59e0b",
        "#ef4444",
      ],
    },
  ],
}

  return (

    <div className="min-h-screen text-white bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900">

<div className="fixed top-0 left-0 right-0 h-20 bg-slate-900/70 backdrop-blur-xl border-b border-slate-700 flex items-center justify-between px-8 z-50">

<h1 className="text-3xl font-bold text-cyan-400">
  🤖 Emotion AI Dashboard
</h1>

<div className="flex items-center gap-6">

  <div className="flex items-center gap-2">
    <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div>
    <span>LIVE</span>
  </div>

</div>

</div>

      {/* Main Content */}
      <div className="flex-1 p-8 mt-24">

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

  <Webcam
    ref={webcamRef}
    screenshotFormat="image/jpeg"
    audio={false}
    className="rounded-3xl w-full h-72 object-cover border-4 border-cyan-400 shadow-2xl shadow-cyan-500/30"
  />

  {students.map((student, index) => {

    const box = student.box

    if (!box) return null

    return (

      <div
      key={index}
      className="absolute border-2 border-green-400 rounded-md shadow-lg shadow-green-400/50"
        style={{
          left: `${box.x}px`,
          top: `${box.y}px`,
          width: `${box.w}px`,
          height: `${box.h}px`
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

  {Object.keys(emotionCounts).length > 0 ? (

    <div className="h-72">
      <Pie
        data={chartData}
        options={{
          responsive: true,
          maintainAspectRatio: false,
        }}
      />
    </div>

  ) : (

    <p className="text-cyan-400">
      Waiting for emotions...
    </p>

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

        {history.map((item) => (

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
  )
}

export default App