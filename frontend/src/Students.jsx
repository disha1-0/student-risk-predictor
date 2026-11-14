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
      const response = await fetch('https://student-risk-predictor-083y.onrender.com/students')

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
        `https://student-risk-predictor-083y.onrender.com/students/${studentId}`,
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
      alert(err.message || 'Unable to delete student.');
    }
  }
}