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

  const [students, setStudents] = useState([])
const [engagement, setEngagement] = useState(0)

  const detectEmotion = async () => {

    if (!webcamRef.current) return

    const imageSrc = webcamRef.current.getScreenshot()

    if (!imageSrc) return

    try {

      const response = await fetch(
        "http://127.0.0.1:8000/detect-emotion",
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

      const data = await response.json()

      console.log(data)

      setStudents(data.students || [])
      setEngagement(data.engagement || 0)

    } catch (error) {

      console.error(error)
    }
  }

  useEffect(() => {

    const interval = setInterval(() => {

      detectEmotion()

    }, 3000)

    return () => clearInterval(interval)

  }, [])

  const emotionCounts = {}

students.forEach((student) => {
  const emotion = student.emotion

  emotionCounts[emotion] =
    (emotionCounts[emotion] || 0) + 1
})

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

    <div className="min-h-screen bg-gray-950 text-white flex">

      {/* Sidebar */}
      <div className="w-64 bg-gray-900 p-6 border-r border-gray-800">

        <h1 className="text-3xl font-bold mb-10">
          Emotion AI 🚀
        </h1>

        <ul className="space-y-6 text-lg">

          <li className="hover:text-cyan-400 cursor-pointer">
            Dashboard
          </li>

          <li className="hover:text-cyan-400 cursor-pointer">
            Analytics
          </li>

          <li className="hover:text-cyan-400 cursor-pointer">
            Reports
          </li>

          <li className="hover:text-cyan-400 cursor-pointer">
            Settings
          </li>

        </ul>

      </div>

      {/* Main Content */}
      <div className="flex-1 p-8">

        <h1 className="text-5xl font-bold mb-10">
          Real-Time Emotion Recognition Dashboard
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Webcam */}
          <div className="bg-gray-900 rounded-2xl p-6 shadow-lg">

            <h2 className="text-2xl font-semibold mb-4">
              Live Camera Feed
            </h2>

            <Webcam
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              audio={false}
              className="rounded-xl w-full h-72 object-cover"
            />

            <div className="mt-6">

              <h3 className="text-xl font-semibold">
                Total Faces Detected
              </h3>

              <p className="text-5xl text-cyan-400 font-bold mt-2">
                {students.length}
              </p>
              <div className="mt-8 bg-gray-800 rounded-xl p-4">

              <h3 className="text-xl font-semibold">
                Engagement Score
              </h3>
            
              <p className="text-5xl font-bold text-green-400 mt-2">
                {engagement}%
              </p>
            
              <p className="text-lg mt-2">
                {
      engagement >= 80
        ? "🟢 Excellent"
        : engagement >= 60            
        ? "🟡 Good"
        : engagement >= 40
        ? "🟠 Average"
        : "🔴 Poor"
    }
  </p>

</div>

            </div>

          </div>

          {/* Emotion Detection */}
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

                    <p className="text-lg">
                      👤 Student {index + 1}
                    </p>

                    <p className="text-cyan-400 text-2xl font-bold mt-2 capitalize">
                      {student.emotion}
                    </p>

                  </div>

                ))

              ) : (

                <p className="text-cyan-400 text-3xl font-bold">
                  No Emotion Detected
                </p>

              )}

            </div>

          </div>
{/* Analytics */}
<div className="bg-gray-900 rounded-2xl p-6 shadow-lg">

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

    <p className="text-cyan-400 text-2xl">
      Waiting for emotions...
    </p>

  )}

</div>
</div>

</div>

</div>
)
}

export default App