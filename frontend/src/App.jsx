import vipsLogo from './assets/vips logo.webp'
import { useState, useEffect } from 'react'
import Predict from './Predict'
import Students from './Students'
import UploadData from './UploadData'
import Settings from './Settings'
import './App.css'

function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [highRiskRecommendations, setHighRiskRecommendations] = useState({})
  const [loadingRecommendation, setLoadingRecommendation] = useState(null)

  // Fetch students from database
  const fetchStudents = async () => {
    try {
      const response = await fetch('http://https://student-risk-predictor-083y.onrender.com/students')
      const data = await response.json()
      setStudents(data)
    } catch (error) {
      console.log('Unable to load students')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStudents()
  }, [activePage])

  // Get student risk
  const getRisk = (student) => {
    return student.predicted_risk || 'Not assessed'
  }

  // Student statistics
  const total = students.length

  const assessedStudents = students.filter(
    student => student.predicted_risk
  )

  const assessedTotal = assessedStudents.length

  const low = assessedStudents.filter(
    student => getRisk(student) === 'Low'
  ).length

  const medium = assessedStudents.filter(
    student => getRisk(student) === 'Medium'
  ).length

  const high = assessedStudents.filter(
    student => getRisk(student) === 'High'
  ).length

  // Risk percentages for distribution bar
  const percentage = (count) =>
    assessedTotal === 0
      ? 0
      : ((count / assessedTotal) * 100).toFixed(1)

  // High-risk students
  const highRiskStudents = assessedStudents.filter(
    student => getRisk(student) === 'High'
  )

  // Fetch intervention recommendations
  const fetchHighRiskRecommendations = async (studentId) => {
    setLoadingRecommendation(studentId)

    try {
      const response = await fetch(
        `http://https://student-risk-predictor-083y.onrender.com/students/${studentId}/recommendations`
      )

      const data = await response.json()

      if (!response.ok || data.error) {
        throw new Error('Unable to fetch recommendations')
      }

      setHighRiskRecommendations(prev => ({
        ...prev,
        [studentId]: data
      }))

    } catch (error) {
      console.log(error)
    } finally {
      setLoadingRecommendation(null)
    }
  }

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">

        <h2>🎓 StudentTrack</h2>

        <nav>
          <a
            className={activePage === 'dashboard' ? 'active' : ''}
            onClick={() => setActivePage('dashboard')}
          >
            ▦ Dashboard
          </a>

          <a
            className={activePage === 'students' ? 'active' : ''}
            onClick={() => setActivePage('students')}
          >
            👨‍🎓 Students
          </a>

          <a
            className={activePage === 'predict' ? 'active' : ''}
            onClick={() => setActivePage('predict')}
          >
            📊 Risk Analysis
          </a>

          <a
            className={activePage === 'upload' ? 'active' : ''}
            onClick={() => setActivePage('upload')}
          >
            📁 Upload Data
          </a>

          <a
            className={activePage === 'interventions' ? 'active' : ''}
            onClick={() => setActivePage('interventions')}
          >
            💡 Interventions
          </a>
        </nav>

        <div className="sidebar-bottom">
          <a
            className={activePage === 'settings' ? 'active' : ''}
            onClick={() => setActivePage('settings')}
          >
            ⚙ Settings
          </a>
        </div>

      </aside>

      {/* Main Content */}
      <main className="main-content">

        {/* Dashboard */}
        {activePage === 'dashboard' && (
          <>

            {/* Institution Header */}
            <div className="institution-header">

              <img src={vipsLogo} alt="VIPS Logo" />

              <div>
                <h2>Vivekananda Institute of Professional Studies</h2>
                <p>Technical Campus, New Delhi</p>
              </div>

            </div>

            <header>
              <div>
                <p>
                  Welcome back! Here's your student performance overview.
                </p>
              </div>

              <div className="profile">DJ</div>
            </header>

            {/* Four Statistics Cards */}
            <section className="stats">

              <div className="card">
                <p>Total Students</p>
                <h2>{loading ? '...' : total}</h2>
                <span>Registered students</span>
              </div>

              <div className="card">
                <p>Low Risk</p>
                <h2 className="green">
                  {loading ? '...' : low}
                </h2>
                <span>Students performing well</span>
              </div>

              <div className="card">
                <p>Medium Risk</p>
                <h2 className="orange">
                  {loading ? '...' : medium}
                </h2>
                <span>Students needing attention</span>
              </div>

              <div className="card">
                <p>High Risk</p>
                <h2 className="red">
                  {loading ? '...' : high}
                </h2>
                <span>Students needing immediate support</span>
              </div>

            </section>

            {/* Risk Distribution and Quick Actions */}
            <section className="content-grid">

              {/* Student Risk Distribution */}
              <div className="panel">

                <h3>Student Risk Distribution</h3>

                <p>Overview of student academic risk</p>

                <div className="risk-bar">

                  <div
                    className="low"
                    style={{ width: `${percentage(low)}%` }}
                  ></div>

                  <div
                    className="medium"
                    style={{ width: `${percentage(medium)}%` }}
                  ></div>

                  <div
                    className="high"
                    style={{ width: `${percentage(high)}%` }}
                  ></div>

                </div>

                <div className="legend">
                  <span>🟢 Low Risk ({percentage(low)}%)</span>
                  <span>🟠 Medium Risk ({percentage(medium)}%)</span>
                  <span>🔴 High Risk ({percentage(high)}%)</span>
                </div>

                <p>Assessed students: {assessedTotal}</p>

              </div>

              {/* Quick Actions */}
              <div className="panel">

                <h3>Quick Actions</h3>

                <button onClick={() => setActivePage('students')}>
                  + Add Student
                </button>

                <button onClick={() => setActivePage('upload')}>
                  📁 Upload CSV
                </button>

                <button onClick={() => setActivePage('predict')}>
                  🔍 Predict Student Risk
                </button>

                <button onClick={() => setActivePage('interventions')}>
                  💡 View Interventions
                </button>

              </div>

            </section>

            {/* High Risk Students */}
            <section className="panel dashboard-high-risk">

              <div className="dashboard-section-header">
                <div>
                  <h3>⚠️ Students Requiring Attention</h3>
                  <p>Students currently identified as high academic risk.</p>
                </div>

                <button onClick={() => setActivePage('interventions')}>
                  View All
                </button>
              </div>

              {loading ? (
                <p>Loading students...</p>
              ) : highRiskStudents.length === 0 ? (
                <p>No high-risk students identified currently.</p>
              ) : (

                <table>
                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>Department</th>
                      <th>Attendance</th>
                      <th>Internal Marks</th>
                      <th>Risk Level</th>
                    </tr>
                  </thead>

                  <tbody>
                    {highRiskStudents.map(student => (
                      <tr key={student.id}>
                        <td>{student.name}</td>
                        <td>{student.department}</td>
                        <td>{student.attendance}%</td>
                        <td>{student.marks}</td>
                        <td>
                          <span className="high-risk-badge">
                            High Risk
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

              )}

            </section>

          </>
        )}

        {/* Students Page */}
        {activePage === 'students' && <Students />}

        {/* Upload Data Page */}
        {activePage === 'upload' && <UploadData />}

        {/* Predict Risk Page */}
        {activePage === 'predict' && <Predict />}

        {/* Interventions Page */}
        {activePage === 'interventions' && (

          <div className="interventions-page">

            <header>
              <div>
                <h1>Student Interventions</h1>
                <p>
                  Personalized academic support for at-risk students.
                </p>
              </div>
            </header>

            <section className="panel">

              <h3>High-Risk Students</h3>

              {highRiskStudents.length === 0 ? (

                <p>No high-risk students identified currently.</p>

              ) : (

                <table>

                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>Department</th>
                      <th>Attendance</th>
                      <th>Internal Marks</th>
                      <th>Recommendations</th>
                      <th>Intervention Status</th>
                    </tr>
                  </thead>

                  <tbody>

                    {highRiskStudents.map(student => (

                      <tr key={student.id}>

                        <td>{student.name}</td>

                        <td>{student.department}</td>

                        <td>{student.attendance}%</td>

                        <td>{student.marks}</td>

                        <td>

                          <button
                            onClick={() => {
                              if (highRiskRecommendations[student.id]) {

                                setHighRiskRecommendations(prev => {
                                  const updated = { ...prev }
                                  delete updated[student.id]
                                  return updated
                                })

                              } else {
                                fetchHighRiskRecommendations(student.id)
                              }
                            }}
                            disabled={loadingRecommendation === student.id}
                          >
                            {loadingRecommendation === student.id
                              ? 'Loading...'
                              : highRiskRecommendations[student.id]
                                ? 'Hide Recommendations'
                                : 'View Recommendations'}
                          </button>

                          {highRiskRecommendations[student.id] && (

                            <ul>
                              {highRiskRecommendations[student.id]
                                .recommendations?.map((item, index) => (
                                  <li key={index}>{item}</li>
                                ))}
                            </ul>

                          )}

                        </td>

                        <td>

                          <select
                            defaultValue={student.intervention_status || 'Pending'}
                            onChange={async (e) => {

                              const response = await fetch(
                                `http://https://student-risk-predictor-083y.onrender.com/students/${student.id}/intervention-status`,
                                {
                                  method: 'PUT',
                                  headers: {
                                    'Content-Type': 'application/json'
                                  },
                                  body: JSON.stringify({
                                    status: e.target.value
                                  })
                                }
                              )

                              const result = await response.json()

                              if (result.error) {
                                alert(result.error)
                              } else {
                                alert('Intervention status updated!')
                              }

                            }}
                          >

                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>

                          </select>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              )}

            </section>

          </div>

        )}

        {/* Settings Page */}
        {activePage === 'settings' && <Settings />}

      </main>

    </div>
  )
}

export default App