import { useState } from "react"

function StudentRegistration({ webcamRef }) {

  const [name, setName] = useState("")
  const [rollNumber, setRollNumber] = useState("")
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)

  const registerStudent = async () => {

    if (!name || !rollNumber) {
      setMessage("Please enter student name and roll number.")
      return
    }

    if (!webcamRef.current) {
      setMessage("Camera is not available.")
      return
    }

    setLoading(true)
    setMessage("Registering student...")

    try {

      const image = webcamRef.current.getScreenshot()

      const response = await fetch(
        "http://127.0.0.1:8000/register-student",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: name,
            roll_number: rollNumber,
            image: image
          })
        }
      )

      const data = await response.json()

      if (data.error) {
        setMessage(data.error)
      } else {
        setMessage("Student registered successfully! ✅")
        setName("")
        setRollNumber("")
      }

    } catch (error) {
      console.error(error)
      setMessage("Registration failed. Please check the backend.")
    }

    setLoading(false)
  }

  return (
    <section className="mt-10">

      <h2 className="text-2xl font-bold text-white mb-2">
        Student Registration
      </h2>

      <p className="text-gray-400 mb-6">
        Register a student using the live camera for attendance.
      </p>

      <div className="bg-gray-900 rounded-2xl p-6 border border-gray-700">

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          <input
            type="text"
            placeholder="Student Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-4 py-3 rounded-xl bg-gray-800 text-white border border-gray-700 outline-none focus:border-cyan-400"
          />

          <input
            type="text"
            placeholder="Roll Number"
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            className="px-4 py-3 rounded-xl bg-gray-800 text-white border border-gray-700 outline-none focus:border-cyan-400"
          />

        </div>

        <button
          onClick={registerStudent}
          disabled={loading}
          className="mt-5 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-semibold disabled:opacity-50"
        >
          {loading ? "Registering..." : "Register Student"}
        </button>

        {message && (
          <p className="mt-4 text-gray-300">
            {message}
          </p>
        )}

        <p className="mt-4 text-sm text-gray-500">
          Make sure only one student's face is visible in the camera while registering.
        </p>

      </div>

    </section>
  )
}

export default StudentRegistration