function Settings() {
  return (
    <div className="settings-page">

      <header className="settings-header">
        <div>
          <h1>Settings</h1>
          <p>Manage your application preferences and information.</p>
        </div>
      </header>

      <div className="settings-grid">

        {/* Institution Details */}
        <div className="settings-card">
          <h2>🏛️ Institution Details</h2>

          <p><strong>Institution</strong></p>
          <span>Vivekananda Institute of Professional Studies</span>

          <p><strong>Application</strong></p>
          <span>Student Academic Performance Predictor</span>
        </div>

        {/* Model Information */}
        <div className="settings-card">
          <h2>🤖 Model Information</h2>

          <p><strong>Model</strong></p>
          <span>XGBoost Classifier</span>

          <p><strong>Purpose</strong></p>
          <span>Student Academic Risk Prediction</span>

          <p><strong>Risk Categories</strong></p>
          <span>Low, Medium, High</span>
        </div>

        {/* Model Performance */}
<div className="settings-card model-performance">
  <h2>📈 Model Performance</h2>

  <div className="app-info-grid">

    <div>
      <strong>Accuracy</strong>
      <p>84.7%</p>
    </div>

    <div>
      <strong>Precision</strong>
      <p>81.8%</p>
    </div>

    <div>
      <strong>Recall</strong>
      <p>82.5%</p>
    </div>

    <div>
      <strong>F1 Score</strong>
      <p>82.1%</p>
    </div>

    <div>
      <strong>High-Risk Recall</strong>
      <p>86.3%</p>
    </div>

  </div>

</div>

        {/* Application Information */}
        <div className="settings-card application-info">
          <h2>⚙️ Application Information</h2>

          <div className="app-info-grid">

            <div>
              <strong>Application Name</strong>
              <p>StudentTrack</p>
            </div>

            <div>
              <strong>Version</strong>
              <p>1.0</p>
            </div>

            <div>
              <strong>Frontend</strong>
              <p>React.js</p>
            </div>

            <div>
              <strong>Backend</strong>
              <p>Python – FastAPI</p>
            </div>

            <div>
              <strong>Database</strong>
              <p>SQLite</p>
            </div>

          </div>
        </div>

        {/* About Application */}
        <div className="settings-card about-application">
          <h2>ℹ️ About Application</h2>

          <p>
            StudentTrack helps monitor student academic performance,
            identify students at academic risk and provide suitable
            recommendations for early intervention.
          </p>
        </div>

      </div>
    </div>
  )
}

export default Settings