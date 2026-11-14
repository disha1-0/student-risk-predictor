import { useState, useEffect } from 'react'

function Students() {
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [recommendations, setRecommendations] = useState({})
  const [loadingRecommendations, setLoadingRecommendations] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingStudent, setDeletingStudent] = useState(null)
  const [selectedStudent, setSelectedStudent] = useState(null)

  // Edit states
  const [isEditing, setIsEditing] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')

  const initialForm = {
    name: '',
    department: 'Computer Science',
    semester: 1,
    attendance: '',
    marks: '',
    lab_score: '',
    assignment_delay_rate: '',
    study_hours_per_week: '',
    prior_gpa: ''
  }

  const [form, setForm] = useState(initialForm)
  const [editForm, setEditForm] = useState(initialForm)

  // Fetch students
  const fetchStudents = async () => {
    try {
      const response = await fetch('http://https://student-risk-predictor-083y.onrender.com/students')

      if (!response.ok) {
        throw new Error('Could not load students')
      }

      const data = await response.json()
      setStudents(data)
      setError('')
    } catch (err) {
      setError('Unable to connect to the database.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStudents()
  }, [])

  // Delete student
  const handleDelete = async (studentId, studentName) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete ' + studentName + '?'
    )

    if (!confirmDelete) return

    try {
      setDeletingStudent(studentId)

      const response = await fetch(
        `http://https://student-risk-predictor-083y.onrender.com/students/${studentId}`,
        {
          method: 'DELETE'
        }
      )

      const data = await response.json()

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Unable to delete student')
      }

      await fetchStudents()

      setRecommendations(prev => {
        const updated = { ...prev }
        delete updated[studentId]
        return updated
      })

      if (selectedStudent?.id === studentId) {
        setSelectedStudent(null)
      }

      alert('Student deleted successfully!')

    } catch (err) {
      alert(err.message || 'Unable to delete student.')
    } finally {
      setDeletingStudent(null)
    }
  }

  // Handle add form changes
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  // Add student
  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const response = await fetch('http://https://student-risk-predictor-083y.onrender.com/students', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...form,
          semester: Number(form.semester),
          attendance: Number(form.attendance),
          marks: Number(form.marks),
          lab_score: Number(form.lab_score),
          assignment_delay_rate: Number(form.assignment_delay_rate),
          study_hours_per_week: Number(form.study_hours_per_week),
          prior_gpa: Number(form.prior_gpa)
        })
      })

      if (!response.ok) {
        throw new Error('Could not save student')
      }

      await response.json()
      await fetchStudents()

      setForm(initialForm)
      setShowForm(false)
      setError('')

    } catch (err) {
      setError('Unable to save student. Please try again.')
    }
  }

  // Fetch student recommendations
  const fetchRecommendations = async (studentId) => {
    setLoadingRecommendations(studentId)

    try {
      const response = await fetch(
        `http://https://student-risk-predictor-083y.onrender.com/students/${studentId}/recommendations`
      )

      const data = await response.json()

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Could not fetch recommendations')
      }

      setRecommendations(prev => ({
        ...prev,
        [studentId]: data
      }))

    } catch (error) {
      console.error('Error fetching recommendations:', error)

      setRecommendations(prev => ({
        ...prev,
        [studentId]: {
          error: 'Unable to load recommendations.'
        }
      }))

    } finally {
      setLoadingRecommendations(null)
    }
  }

  // Open student profile
  const openProfile = (student) => {
    setSelectedStudent(student)
    setIsEditing(false)
    setEditError('')

    if (!recommendations[student.id]) {
      fetchRecommendations(student.id)
    }
  }

  // Start editing profile
  const startEditing = () => {
    setEditForm({
      name: selectedStudent.name,
      department: selectedStudent.department,
      semester: selectedStudent.semester,
      attendance: selectedStudent.attendance,
      marks: selectedStudent.marks,
      lab_score: selectedStudent.lab_score,
      assignment_delay_rate: selectedStudent.assignment_delay_rate,
      study_hours_per_week: selectedStudent.study_hours_per_week,
      prior_gpa: selectedStudent.prior_gpa
    })

    setEditError('')
    setIsEditing(true)
  }

  // Handle edit form changes
  const handleEditChange = (e) => {
    setEditForm({
      ...editForm,
      [e.target.name]: e.target.value
    })
  }

  // Save edited student details
  const handleEditSubmit = async (e) => {
    e.preventDefault()

    try {
      setSavingEdit(true)
      setEditError('')

      const updatedData = {
        name: editForm.name.trim(),
        department: editForm.department,
        semester: Number(editForm.semester),
        attendance: Number(editForm.attendance),
        marks: Number(editForm.marks),
        lab_score: Number(editForm.lab_score),
        assignment_delay_rate: Number(editForm.assignment_delay_rate),
        study_hours_per_week: Number(editForm.study_hours_per_week),
        prior_gpa: Number(editForm.prior_gpa)
      }

      const response = await fetch(
        `http://https://student-risk-predictor-083y.onrender.com/students/${selectedStudent.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(updatedData)
        }
      )

      const data = await response.json()

      if (!response.ok || data.error) {
        throw new Error(
          data.detail || data.error || 'Unable to update student'
        )
      }

      // Update selected profile immediately
      const updatedStudent = {
        ...selectedStudent,
        ...updatedData,
        predicted_risk: data.predicted_risk,
        confidence: data.confidence
      }

      setSelectedStudent(updatedStudent)

      // Update students table
      setStudents(prev =>
        prev.map(student =>
          student.id === updatedStudent.id
            ? updatedStudent
            : student
        )
      )

      // Refresh recommendations
      setRecommendations(prev => {
        const updated = { ...prev }
        delete updated[selectedStudent.id]
        return updated
      })

      setIsEditing(false)

      await fetchRecommendations(selectedStudent.id)

    } catch (err) {
      setEditError(
        typeof err.message === 'string'
          ? err.message
          : 'Unable to update student.'
      )
    } finally {
      setSavingEdit(false)
    }
  }

  // Search students
  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(search.toLowerCase()) ||
    student.department.toLowerCase().includes(search.toLowerCase())
  )

  // Get student risk
  const getRisk = (student) => {
    return student.predicted_risk || 'Not assessed'
  }

  // Risk badge colour mapping
  const getRiskClass = (risk) => {
    switch (risk) {
      case 'Low':
        return 'low-badge'
      case 'Medium':
        return 'medium-badge'
      case 'High':
        return 'high-badge'
      default:
        return 'not-assessed-badge'
    }
  }

  // Reusable edit input
  const renderEditInput = (label, name, type = 'number', min, max, step) => (
    <>
      <label>{label}</label>
      <input
        type={type}
        name={name}
        value={editForm[name]}
        onChange={handleEditChange}
        min={min}
        max={max}
        step={step}
        required
      />
    </>
  )

  return (
    <div className="students-page">

      <header>
        <div>
          <h1>Students</h1>
          <p>Manage and monitor student academic records.</p>
        </div>

        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ Add Student'}
        </button>
      </header>

      {error && <p className="no-students">{error}</p>}

      {/* Add Student Form */}
      {showForm && (
        <div className="panel student-form-panel">
          <h3>Add New Student</h3>

          <form className="student-form" onSubmit={handleSubmit}>

            <label>Student Name</label>
            <input
              type="text"
              name="name"
              placeholder="Enter student name"
              value={form.name}
              onChange={handleChange}
              required
            />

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

            <label>Attendance (%)</label>
            <input
              type="number"
              name="attendance"
              min="0"
              max="100"
              value={form.attendance}
              onChange={handleChange}
              required
            />

            <label>Internal Marks</label>
            <input
              type="number"
              name="marks"
              min="0"
              max="100"
              value={form.marks}
              onChange={handleChange}
              required
            />

            <label>Lab Score (0-100)</label>
            <input
              type="number"
              name="lab_score"
              min="0"
              max="100"
              value={form.lab_score}
              onChange={handleChange}
              required
            />

            <label>Assignment Delay Rate (%)</label>
            <input
              type="number"
              name="assignment_delay_rate"
              min="0"
              max="100"
              value={form.assignment_delay_rate}
              onChange={handleChange}
              required
            />

            <label>Study Hours per Week</label>
            <input
              type="number"
              name="study_hours_per_week"
              min="0"
              max="168"
              value={form.study_hours_per_week}
              onChange={handleChange}
              required
            />

            <label>Previous GPA (0-10)</label>
            <input
              type="number"
              name="prior_gpa"
              min="0"
              max="10"
              step="0.01"
              value={form.prior_gpa}
              onChange={handleChange}
              required
            />

            <button type="submit">Save Student</button>

          </form>
        </div>
      )}

      {/* Student Records */}
      <div className="panel student-table-panel">

        <div className="student-table-header">
          <h3>Student Records ({filteredStudents.length})</h3>

          <div className="student-search">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Search by name or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <p>Loading students...</p>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>Attendance</th>
                  <th>Internal Marks</th>
                  <th>Risk Level</th>
                  <th>Confidence</th>
                  <th>Recommendations</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map(student => {
                  const risk = getRisk(student)

                  return (
                    <tr
                      key={student.id}
                      className={risk === 'High' ? 'high-risk-row' : ''}
                    >
                      <td>{student.name}</td>
                      <td>{student.department}</td>
                      <td>{student.semester}</td>
                      <td>{student.attendance}%</td>
                      <td>{student.marks}</td>

                      <td>
                        <span className={`badge ${getRiskClass(risk)}`}>
                          {risk}
                        </span>
                      </td>

                      <td>
                        {student.confidence != null
                          ? `${student.confidence}%`
                          : '—'}
                      </td>

                      <td>
                        <button
                          onClick={() => {
                            if (recommendations[student.id]) {
                              setRecommendations(prev => {
                                const updated = { ...prev }
                                delete updated[student.id]
                                return updated
                              })
                            } else {
                              fetchRecommendations(student.id)
                            }
                          }}
                          disabled={loadingRecommendations === student.id}
                        >
                          {loadingRecommendations === student.id
                            ? 'Loading...'
                            : recommendations[student.id]
                              ? 'Hide'
                              : 'View'}
                        </button>

                        {recommendations[student.id] && (
                          <div style={{
                            marginTop: '10px',
                            minWidth: '220px',
                            whiteSpace: 'normal'
                          }}>

                            {recommendations[student.id].error ? (
                              <p>
                                {recommendations[student.id].error}
                              </p>
                            ) : (
                              <>
                                <strong>
                                  {recommendations[student.id].risk_level} Risk
                                </strong>

                                <ul style={{ paddingLeft: '18px' }}>
                                  {recommendations[student.id].recommendations.map(
                                    (item, index) => (
                                      <li key={index} style={{ marginTop: '5px' }}>
                                        {item}
                                      </li>
                                    )
                                  )}
                                </ul>
                              </>
                            )}

                          </div>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td>
                        <button
                          onClick={() => openProfile(student)}
                          style={{ marginRight: '8px' }}
                        >
                          View Profile
                        </button>

                        <button
                          onClick={() =>
                            handleDelete(student.id, student.name)
                          }
                          disabled={deletingStudent === student.id}
                          style={{
                            backgroundColor: '#dc3545',
                            color: 'white',
                            border: 'none',
                            padding: '8px 12px',
                            borderRadius: '5px',
                            cursor: 'pointer'
                          }}
                        >
                          {deletingStudent === student.id
                            ? 'Deleting...'
                            : 'Delete'}
                        </button>
                      </td>

                    </tr>
                  )
                })}
              </tbody>
            </table>

            {filteredStudents.length === 0 && (
              <p className="no-students">No students found.</p>
            )}
          </>
        )}

      </div>

      {/* Student Profile Modal */}
      {selectedStudent && (
        <div
          className="profile-overlay"
          onClick={() => {
            if (!savingEdit) {
              setSelectedStudent(null)
              setIsEditing(false)
            }
          }}
        >
          <div
            className="profile-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="profile-modal-header">
              <div>
                <h2>{selectedStudent.name}</h2>
                <p>
                  {selectedStudent.department} · Semester {selectedStudent.semester}
                </p>
              </div>

              <button
                className="profile-close"
                onClick={() => {
                  setSelectedStudent(null)
                  setIsEditing(false)
                }}
                disabled={savingEdit}
              >
                ✕
              </button>
            </div>

            {/* Risk Information */}
            <div className="profile-risk-section">
              <span>Predicted Risk Level</span>

              <span className={`badge ${getRiskClass(getRisk(selectedStudent))}`}>
                {getRisk(selectedStudent)}
              </span>

              <p>
                Confidence: {selectedStudent.confidence != null
                  ? `${selectedStudent.confidence}%`
                  : 'Not available'}
              </p>
            </div>

            {/* Edit Mode */}
            {isEditing ? (

              <div>
                <h3>Edit Student Details</h3>

                <form
                  className="student-form"
                  onSubmit={handleEditSubmit}
                >

                  {renderEditInput(
                    'Student Name',
                    'name',
                    'text'
                  )}

                  <label>Department</label>
                  <select
                    name="department"
                    value={editForm.department}
                    onChange={handleEditChange}
                  >
                    <option>Computer Science</option>
                    <option>Mathematics</option>
                    <option>Commerce</option>
                    <option>Management</option>
                  </select>

                  <label>Semester</label>
                  <select
                    name="semester"
                    value={editForm.semester}
                    onChange={handleEditChange}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>

                  {renderEditInput('Attendance (%)', 'attendance', 'number', 0, 100)}
                  {renderEditInput('Internal Marks', 'marks', 'number', 0, 100)}
                  {renderEditInput('Lab Score', 'lab_score', 'number', 0, 100)}
                  {renderEditInput('Assignment Delay Rate (%)', 'assignment_delay_rate', 'number', 0, 100)}
                  {renderEditInput('Study Hours per Week', 'study_hours_per_week', 'number', 0, 168)}
                  {renderEditInput('Previous GPA', 'prior_gpa', 'number', 0, 10, 0.01)}

                  {editError && (
                    <p style={{
                      color: '#dc3545',
                      marginTop: '10px'
                    }}>
                      {editError}
                    </p>
                  )}

                  <div style={{
                    display: 'flex',
                    gap: '10px',
                    marginTop: '15px'
                  }}>

                    <button
                      type="submit"
                      disabled={savingEdit}
                    >
                      {savingEdit ? 'Saving...' : 'Save Changes'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false)
                        setEditError('')
                      }}
                      disabled={savingEdit}
                    >
                      Cancel
                    </button>

                  </div>

                </form>
              </div>

            ) : (

              <>
                {/* Academic Overview */}
                <h3>Academic Overview</h3>

                <div className="profile-details-grid">

                  <div className="profile-detail-card">
                    <span>Attendance</span>
                    <strong>{selectedStudent.attendance}%</strong>
                  </div>

                  <div className="profile-detail-card">
                    <span>Internal Marks</span>
                    <strong>{selectedStudent.marks}/100</strong>
                  </div>

                  <div className="profile-detail-card">
                    <span>Lab Score</span>
                    <strong>{selectedStudent.lab_score}/100</strong>
                  </div>

                  <div className="profile-detail-card">
                    <span>Assignment Delay</span>
                    <strong>{selectedStudent.assignment_delay_rate}%</strong>
                  </div>

                  <div className="profile-detail-card">
                    <span>Study Hours / Week</span>
                    <strong>{selectedStudent.study_hours_per_week} hrs</strong>
                  </div>

                  <div className="profile-detail-card">
                    <span>Previous GPA</span>
                    <strong>{selectedStudent.prior_gpa}/10</strong>
                  </div>

                </div>

                {/* Recommendations */}
                <h3>Recommended Interventions</h3>

                {loadingRecommendations === selectedStudent.id ? (
                  <p>Loading recommendations...</p>
                ) : recommendations[selectedStudent.id]?.error ? (
                  <p>{recommendations[selectedStudent.id].error}</p>
                ) : recommendations[selectedStudent.id]?.recommendations ? (
                  <ul className="profile-recommendations">
                    {recommendations[selectedStudent.id].recommendations.map(
                      (item, index) => (
                        <li key={index}>{item}</li>
                      )
                    )}
                  </ul>
                ) : (
                  <p>No recommendations available.</p>
                )}

                {/* Edit Profile Button */}
                <button
                  onClick={startEditing}
                  style={{
                    marginTop: '20px',
                    padding: '10px 18px',
                    border: 'none',
                    borderRadius: '7px',
                    backgroundColor: '#2563eb',
                    color: 'white',
                    cursor: 'pointer'
                  }}
                >
                  ✏️ Edit Profile
                </button>

              </>
            )}

          </div>
        </div>
      )}

    </div>
  )
}

export default Students