import { useState, useEffect } from 'react'

function UploadData() {
  const [csvFile, setCsvFile] = useState(null)
  const [uploadMessage, setUploadMessage] = useState('')
  const [uploadStatus, setUploadStatus] = useState('')
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [loadingFiles, setLoadingFiles] = useState(true)

  // Convert backend errors into readable messages
  const getErrorMessage = (data) => {
    const error = data.detail || data.error || data.message

    if (typeof error === 'string') {
      return error
    }

    if (Array.isArray(error)) {
      return error.map(item =>
        typeof item === 'string' ? item : JSON.stringify(item)
      ).join('\n')
    }

    if (error && typeof error === 'object') {
      if (error.errors) {
        return Array.isArray(error.errors)
          ? error.errors.join('\n')
          : JSON.stringify(error.errors)
      }

      return error.message || error.error || JSON.stringify(error)
    }

    return 'Upload failed. Please try again.'
  }

  // Fetch uploaded files
  const fetchUploadedFiles = async () => {
    try {
      const response = await fetch('https://student-risk-predictor-083y.onrender.com/uploaded-files')

      if (!response.ok) {
        throw new Error('Unable to fetch uploaded files')
      }

      const data = await response.json()
      setUploadedFiles(data)

    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFiles(false)
    }
  }

  useEffect(() => {
    fetchUploadedFiles()
  }, [])

  // Upload CSV
  const handleCSVUpload = async () => {
    if (!csvFile) {
      setUploadMessage('Please select a CSV file first.')
      return
    }

    const formData = new FormData()
    formData.append('file', csvFile)

    try {
      const response = await fetch('https://student-risk-predictor-083y.onrender.com/upload-csv', {
        method: 'POST',
        body: formData
      })

      const data = await response.json()

      if (!response.ok || data.error) {
        throw new Error(getErrorMessage(data))
      }

      setUploadMessage(
        `${data.students_added} students uploaded successfully!`
      )
      setUploadStatus('success')

      setCsvFile(null)

      // Refresh uploaded files list
      fetchUploadedFiles()

    } catch (err) {
      setUploadMessage(err.message || 'CSV upload failed.')
      setUploadStatus('error')
    }
  }

  // Download sample CSV
  const downloadSampleCSV = () => {
    const csvContent = `student_id,department,semester,attendance_pct,internal_marks,lab_score,assignment_delay_rate,study_hours_per_week,prior_gpa,risk_level
9001,Computer Science,2,85,78,80,10,20,7.5,Low
9002,Computer Science,2,45,30,35,70,5,4.0,High`

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = 'sample_students.csv'
    link.click()

    window.URL.revokeObjectURL(url)
  }

  // Download previously uploaded file
  const downloadUploadedFile = (fileId) => {
    window.open(
      `https://student-risk-predictor-083y.onrender.com/uploaded-files/${fileId}/download`,
      '_blank'
    )
  }

  return (
    <div className="upload-page">

      <header>
        <div>
          <h1>Upload Student Data</h1>
          <p>Upload student records using a CSV file.</p>
        </div>
      </header>

      {/* Upload CSV */}
      <section className="panel">
        <h3>📁 Upload CSV File</h3>

        <p>
          Select a CSV file containing student academic information.
        </p>

        <button onClick={downloadSampleCSV}>
          Download Sample CSV
        </button>

        <input
          type="file"
          accept=".csv"
          onChange={(e) => {
            setCsvFile(e.target.files[0])
            setUploadMessage('')
            setUploadStatus('')
          }}
        />

        <button
          onClick={handleCSVUpload}
          disabled={!csvFile}
          style={{ marginLeft: '10px' }}
        >
          Upload CSV
        </button>

        {uploadMessage && (
          <p className={`upload-message ${uploadStatus}`}>
            {uploadMessage}
          </p>
        )}
      </section>

      {/* Uploaded Files */}
      <section className="panel">
        <h3>📂 Uploaded Files</h3>

        <p>View and download previously uploaded CSV files.</p>

        {loadingFiles ? (
          <p>Loading uploaded files...</p>
        ) : uploadedFiles.length === 0 ? (
          <p>No files uploaded yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>File Name</th>
                <th>Upload Date</th>
                <th>Students Added</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {uploadedFiles.map((file) => (
                <tr key={file.id}>
                  <td>{file.original_filename}</td>
                  <td>{file.uploaded_at}</td>
                  <td>{file.students_added}</td>
                  <td>
                    <button
                      onClick={() => downloadUploadedFile(file.id)}
                    >
                      Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Upload Instructions */}
      <section className="panel">
        <h3>📌 Upload Instructions</h3>

        <p>Only CSV files are accepted.</p>
        <p>Ensure student details are entered correctly.</p>
        <p>Keep column names consistent with the required dataset format.</p>
        <p>Wait for the success message after uploading.</p>
      </section>

      {/* CSV Format Guide */}
      <section className="panel">
        <h3>📋 CSV Format Guide</h3>

        <p>Your CSV file must contain these columns:</p>

        <table>
          <thead>
            <tr>
              <th>Column Name</th>
              <th>Description</th>
            </tr>
          </thead>

          <tbody>
            <tr><td>student_id</td><td>Unique student ID</td></tr>
            <tr><td>department</td><td>Student's department</td></tr>
            <tr><td>semester</td><td>Current semester</td></tr>
            <tr><td>attendance_pct</td><td>Attendance percentage</td></tr>
            <tr><td>internal_marks</td><td>Internal examination marks</td></tr>
            <tr><td>lab_score</td><td>Practical/lab marks</td></tr>
            <tr><td>assignment_delay_rate</td><td>Assignment delay percentage</td></tr>
            <tr><td>study_hours_per_week</td><td>Weekly study hours</td></tr>
            <tr><td>prior_gpa</td><td>Previous GPA</td></tr>
            <tr><td>risk_level</td><td>Existing risk category (optional)</td></tr>
          </tbody>
        </table>
      </section>

    </div>
  )
}

export default UploadData