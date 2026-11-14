import { useState } from 'react'

function Predict() {
  const [form, setForm] = useState({
    semester: 2,
    department: 'Computer Science',
    attendance_pct: '',
    internal_marks: '',
    lab_score: '',
    assignment_delay_rate: '',
    study_hours_per_week: '',
    prior_gpa: ''
  })

  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  const handleReset = () => {
  setForm({
    semester: 2,
    department: 'Computer Science',
    attendance_pct: '',
    internal_marks: '',
    lab_score: '',
    assignment_delay_rate: '',
    study_hours_per_week: '',
    prior_gpa: ''
  })

  setResult(null)
  setError('')
}

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    setError('')

    const studentData = {
      ...form,
      semester: Number(form.semester),
      attendance_pct: Number(form.attendance_pct),
      internal_marks: Number(form.internal_marks),
      lab_score: Number(form.lab_score),
      assignment_delay_rate: Number(form.assignment_delay_rate),
      study_hours_per_week: Number(form.study_hours_per_week),
      prior_gpa: Number(form.prior_gpa)
    }

    try {
      const response = await fetch('http://https://student-risk-predictor-083y.onrender.com/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(studentData)
      })

      if (!response.ok) {
        throw new Error('Prediction failed. Please check your details.')
      }

      const data = await response.json()
      setResult(data)

    } catch (err) {
      setError(err.message)
    }

    setLoading(false)
  }

  return (
    <div className="predict-page">

      <h1>Predict Student Risk</h1>
      <p>Enter academic details to predict the student's risk level.</p>

      <form onSubmit={handleSubmit} className="predict-form">

        <label>Semester</label>
        <select
          name="semester"
          value={form.semester}
          onChange={handleChange}
        >
          {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>

        <label>Department</label>
        <select
          name="department"
          value={form.department}
          onChange={handleChange}
        >
          <option>Computer Science</option>
          <option>Mathematics</option>
          <option>Commerce</option>
          <option>Management</option>
        </select>

        <label>Attendance (%)</label>
        <input
          type="number"
          name="attendance_pct"
          min="0"
          max="100"
          placeholder="e.g. 85"
          required
          value={form.attendance_pct}
          onChange={handleChange}
        />

        <label>Internal Marks (0–100)</label>
        <input
          type="number"
          name="internal_marks"
          min="0"
          max="100"
          placeholder="e.g. 75"
          required
          value={form.internal_marks}
          onChange={handleChange}
        />

        <label>Lab Score (0–100)</label>
        <input
          type="number"
          name="lab_score"
          min="0"
          max="100"
          placeholder="e.g. 80"
          required
          value={form.lab_score}
          onChange={handleChange}
        />

        <label>Assignment Delay Rate (%)</label>
        <input
          type="number"
          name="assignment_delay_rate"
          min="0"
          max="100"
          placeholder="e.g. 10"
          required
          value={form.assignment_delay_rate}
          onChange={handleChange}
        />

        <label>Study Hours Per Week</label>
        <input
          type="number"
          name="study_hours_per_week"
          min="0"
          max="100"
          placeholder="e.g. 20"
          required
          value={form.study_hours_per_week}
          onChange={handleChange}
        />

        <label>Previous GPA (0–10)</label>
        <input
          type="number"
          name="prior_gpa"
          min="0"
          max="10"
          step="0.01"
          placeholder="e.g. 7.5"
          required
          value={form.prior_gpa}
          onChange={handleChange}
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Predicting...' : 'Predict Risk'}
        </button>

        <button
  type="button"
  onClick={handleReset}
  disabled={loading}
>
  Clear Form
</button>

      </form>

      {error && <p className="error">{error}</p>}

      {result && (
  <div className={`prediction-result ${result.predicted_risk.toLowerCase()}-result`}>
    <h2>Prediction Result</h2>
    <h1>{result.predicted_risk} Risk</h1>
    <p>Model Confidence: {result.confidence}%</p>

    <p className="prediction-note">
  Note: This prediction is an AI-generated estimate and should be used
  as guidance for academic support, not as a final decision.
</p>
<h3>Recommended Actions</h3>

<ul className="recommendation-list">
  {result.recommendations.map((item, index) => (
    <li key={index}>{item}</li>
  ))}
</ul>
  </div>
)}

    </div>
  )
}

export default Predict