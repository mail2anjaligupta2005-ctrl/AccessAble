
import { useState, useEffect } from "react";

import {
  LayoutDashboard,
  Upload,
  FileCheck,
  BarChart3,
  Accessibility,
  AlertTriangle,
  CheckCircle,
  FileText,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  Search,
  Menu,
  X,
  History
} from "lucide-react";

import "./index.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const SAMPLE_HTML =
  "<!DOCTYPE html>\n" +
  "<html lang='en'>\n" +
  "<head>\n" +
  "<title>Sample Accessibility Test</title>\n" +
  "</head>\n" +
  "<body>\n" +
  "<h1>Welcome to E-Learning</h1>\n" +
  "<h3>Course Details</h3>\n" +
  "<img src='sample.jpg'>\n" +
  "<a href='#'> </a>\n" +
  "<button></button>\n" +
  "<input type='text'>\n" +
  "<video src='sample.mp4'></video>\n" +
  "</body>\n" +
  "</html>";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [content, setContent] = useState(SAMPLE_HTML);
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);

  const [analysisFilename, setAnalysisFilename] = useState(
    "learning_content.html"
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const [historyData, setHistoryData] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Analyze Content", icon: FileCheck },
    { name: "Upload Material", icon: Upload },
    { name: "Analytics", icon: BarChart3 },
    { name: "History", icon: History }
  ];

  // Fetch saved analysis history
  const fetchHistory = async () => {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await fetch(`${API_URL}/api/history`);

      if (!response.ok) {
        throw new Error("Unable to fetch analysis history.");
      }

      const data = await response.json();
      setHistoryData(data);
    } catch (err) {
      setHistoryError(
        "Cannot load history. Please check whether the backend is running."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // Analyze pasted HTML content
  const analyzeContent = async () => {
    if (!content.trim()) {
      setError("Please enter learning content first.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          content: content,
          filename: "learning_content.html"
        })
      });

      if (!response.ok) {
        const errorData = await response.json();

        throw new Error(
          errorData.detail || "Unable to analyze content."
        );
      }

      const data = await response.json();

      // Store filename together with its analysis result
      setResult({
        ...data,
        filename: "learning_content.html"
      });

      setAnalysisFilename("learning_content.html");
      setActivePage("Analyze Content");

      await fetchHistory();
    } catch (err) {
      setError(err.message || "Cannot connect to the backend.");
    } finally {
      setLoading(false);
    }
  };

  // Upload HTML or TXT file
  const uploadFile = async () => {
    if (!file) {
      setError("Please select an HTML or TXT file.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_URL}/api/upload`, {
        method: "POST",
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Upload failed.");
      }

      const data = await response.json();

      // Store the uploaded filename with its matching result
      setResult({
        ...data,
        filename: file.name
      });

      setAnalysisFilename(file.name);
      setActivePage("Analyze Content");

      await fetchHistory();
    } catch (err) {
      setError(err.message || "Unable to upload the file.");
    } finally {
      setLoading(false);
    }
  };

  // Download PDF accessibility report
  const downloadReport = async () => {
    if (!result) {
      setError("Please analyze content before downloading a report.");
      return;
    }

    setError("");

    try {
      const filename = result.filename || analysisFilename;

      const response = await fetch(`${API_URL}/api/report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          filename: filename,
          result: result
        })
      });

      if (!response.ok) {
        let message = "Unable to generate PDF report.";

        try {
          const errorData = await response.json();
          message = errorData.detail || message;
        } catch {
          // Keep the default error message.
        }

        throw new Error(message);
      }

      const pdfBlob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(pdfBlob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "AccessAble_Report.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      setError(err.message || "Unable to download the PDF report.");
    }
  };

  // Reset analysis
  const resetAnalysis = () => {
    setResult(null);
    setError("");
    setContent(SAMPLE_HTML);
    setFile(null);
    setAnalysisFilename("learning_content.html");
  };

  // Sidebar
  const Sidebar = () => (
    <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <div className="brand">
        <div className="brand-icon">
          <Accessibility size={27} />
        </div>

        <div>
          <h2>AccessAble</h2>
          <span>Inclusive Learning</span>
        </div>

        <button
          className="close-menu"
          onClick={() => setMenuOpen(false)}
        >
          <X size={20} />
        </button>
      </div>

      <div className="nav-heading">MAIN MENU</div>

      <nav>
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => {
                setActivePage(item.name);
                setMenuOpen(false);

                if (item.name === "History") {
                  fetchHistory();
                }
              }}
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="help-card">
          <Sparkles size={22} />
          <h4>Make Learning Inclusive</h4>
          <p>
            Better accessibility creates better learning experiences.
          </p>
        </div>

        <div className="profile">
          <div className="avatar">A</div>
          <div>
            <strong>Admin User</strong>
            <span>Project Workspace</span>
          </div>
        </div>
      </div>
    </aside>
  );

  // Header
  const Header = () => (
    <header className="topbar">
      <button
        className="menu-button"
        onClick={() => setMenuOpen(true)}
      >
        <Menu size={23} />
      </button>

      <div className="search-box">
        <Search size={18} />
        <input placeholder="Search accessibility reports..." />
      </div>

      <div className="topbar-right">
        <span className="system-status">
          <span className="status-dot"></span>
          System Active
        </span>

        <div className="top-avatar">A</div>
      </div>
    </header>
  );

  // Dashboard
  const Dashboard = () => (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Welcome to AccessAble 👋</h1>
          <p>
            Analyze your learning materials and make digital education
            more inclusive.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => setActivePage("Analyze Content")}
        >
          <FileCheck size={18} />
          Start Analysis
        </button>
      </div>

      <div className="welcome-card">
        <div>
          <span className="welcome-label">
            ACCESSIBILITY ANALYTICS
          </span>

          <h2>Making E-Learning Accessible for Everyone</h2>

          <p>
            Identify accessibility barriers in educational content,
            understand potential risks and discover ways to improve
            the learning experience.
          </p>

          <button
            className="welcome-button"
            onClick={() => setActivePage("Analyze Content")}
          >
            Analyze Learning Content →
          </button>
        </div>

        <div className="welcome-art">
          <Accessibility size={100} strokeWidth={1.3} />
          <div className="art-circle"></div>
        </div>
      </div>

      <div className="section-title">
        <h2>Analysis Overview</h2>
        <span>Saved records</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">
            <FileText />
          </div>
          <span>Analyzed Materials</span>
          <h2>{historyData.length}</h2>
          <small>Total saved analyses</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <AlertTriangle />
          </div>
          <span>Detected Issues</span>
          <h2>
            {historyData.reduce(
              (total, item) =>
                total + Number(item.total_issues || 0),
              0
            )}
          </h2>
          <small>Total accessibility findings</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <ShieldCheck />
          </div>
          <span>Average Accessibility Score</span>
          <h2>
            {historyData.length
              ? Math.round(
                  historyData.reduce(
                    (total, item) =>
                      total + Number(item.accessibility_score || 0),
                    0
                  ) / historyData.length
                ) + "%"
              : "--"}
          </h2>
          <small>Based on saved analyses</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <Sparkles />
          </div>
          <span>Latest ML Risk</span>
          <h2>{historyData[0]?.risk_level || "--"}</h2>
          <small>Prototype prediction</small>
        </div>
      </div>

      <div className="section-title">
        <h2>Quick Actions</h2>
      </div>

      <div className="quick-grid">
        <button
          className="quick-card"
          onClick={() => setActivePage("Upload Material")}
        >
          <Upload size={25} />
          <h3>Upload Material</h3>
          <p>Upload HTML or TXT learning content.</p>
        </button>

        <button
          className="quick-card"
          onClick={() => setActivePage("Analyze Content")}
        >
          <FileCheck size={25} />
          <h3>Analyze Content</h3>
          <p>Check content for accessibility issues.</p>
        </button>

        <button
          className="quick-card"
          onClick={() => setActivePage("Analytics")}
        >
          <BarChart3 size={25} />
          <h3>View Analytics</h3>
          <p>Review accessibility statistics.</p>
        </button>

        <button
          className="quick-card"
          onClick={() => {
            setActivePage("History");
            fetchHistory();
          }}
        >
          <History size={25} />
          <h3>Analysis History</h3>
          <p>View previously saved analysis reports.</p>
        </button>
      </div>
    </>
  );

  // Results
  const Results = () => {
    if (!result) return null;

    const issues = result.issues || [];
    const ml = result.ml_analysis || {};

    return (
      <div className="results-section">
        <div className="section-title">
          <div>
            <h2>Analysis Results</h2>
            <p>Latest accessibility analysis findings</p>
          </div>

          <div className="result-actions">
            <button
              className="primary-button"
              onClick={downloadReport}
            >
              <FileText size={18} />
              Download PDF Report
            </button>

            <button
              className="secondary-button"
              onClick={resetAnalysis}
            >
              New Analysis
            </button>
          </div>
        </div>

        <div className="result-summary">
          <div className="score-circle">
            <strong>{result.accessibility_score ?? "--"}</strong>
            <span>/ 100</span>
          </div>

          <div className="score-description">
            <h3>Accessibility Score</h3>
            <p>
              This score is based on the number of issues detected
              by selected automated checks. It is indicative and
              is not an official WCAG rating.
            </p>
          </div>
        </div>

        <div className="stats-grid result-stats">
          <div className="stat-card">
            <span>Total Issues</span>
            <h2>{result.total_issues ?? issues.length}</h2>
          </div>

          <div className="stat-card">
            <span>High Severity</span>
            <h2 className="text-red">
              {result.high_issues ?? 0}
            </h2>
          </div>

          <div className="stat-card">
            <span>Medium Severity</span>
            <h2 className="text-orange">
              {result.medium_issues ?? 0}
            </h2>
          </div>

          <div className="stat-card">
            <span>ML Risk Level</span>
            <h2>{ml.risk_level || "Unknown"}</h2>
          </div>
        </div>

        <div className="panel issue-panel">
          <h3>Detected Accessibility Issues</h3>

          {issues.length === 0 ? (
            <div className="success-message">
              <CheckCircle size={22} />
              No issues were detected by these selected checks.
            </div>
          ) : (
            issues.map((issue, index) => (
              <div className="issue-item" key={index}>
                <div className="issue-heading">
                  <AlertTriangle size={19} />
                  <strong>{issue.type || "Accessibility issue"}</strong>

                  <span
                    className={`severity ${
                      issue.severity === "High" ? "high" : "medium"
                    }`}
                  >
                    {issue.severity || "Medium"}
                  </span>
                </div>

                <p>
                  <strong>Why this matters:</strong> {issue.explanation}
                </p>

                <p>
                  <strong>Recommendation:</strong> {issue.recommendation}
                </p>

                <p>
                  <strong>WCAG Reference:</strong> {issue.wcag_reference}
                </p>

                <p><strong>Detected HTML:</strong></p>
                <code>{issue.element || "Element details unavailable"}</code>

                <p><strong>Suggested corrected HTML:</strong></p>
                <pre className="corrected-code">
                  {issue.corrected_code}
                </pre>
              </div>
            ))
          )}
        </div>

        <div className="panel ml-panel">
          <Sparkles size={23} />

          <div>
            <h3>Machine Learning Risk Analysis</h3>

            <p>
              Prototype Random Forest classification:
              <strong> {ml.risk_level || "Unknown"} Risk</strong>
            </p>

            <small>
              Model confidence: {ml.model_confidence ?? "--"}%.
              Trained on synthetic demonstration examples; this is
              not a validated real-world prediction.
            </small>
          </div>
        </div>
      </div>
    );
  };

  // Analyze content page
  const AnalyzePage = () => (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">ACCESSIBILITY CHECKER</p>
          <h1>Analyze Learning Content</h1>
          <p>
            Paste HTML content below to identify potential accessibility
            barriers.
          </p>
        </div>
      </div>

      <div className="analysis-layout">
        <div className="panel editor-panel">
          <div className="panel-heading">
            <div>
              <h3>Content Editor</h3>
              <p>Enter your HTML learning material</p>
            </div>
            <FileText size={22} />
          </div>

          <textarea
            className="code-editor"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Paste your HTML content here..."
            spellCheck="false"
          />

          <div className="editor-footer">
            <span>HTML / Text content</span>

            <button
              className="secondary-button"
              onClick={resetAnalysis}
            >
              Reset
            </button>
          </div>

          <button
            className="primary-button full-button"
            onClick={analyzeContent}
            disabled={loading}
          >
            {loading ? (
              <RefreshCw className="spin" size={18} />
            ) : (
              <Sparkles size={18} />
            )}

            {loading ? "Analyzing..." : "Analyze Accessibility"}
          </button>

          {error && (
            <div className="error-message">{error}</div>
          )}
        </div>

        <div className="panel info-panel">
          <div className="info-icon">
            <Accessibility size={35} />
          </div>

          <h3>What do we analyze?</h3>

          <ul className="check-list">
            <li>Missing image alternative text</li>
            <li>Heading structure problems</li>
            <li>Links without accessible names</li>
            <li>Buttons without accessible names</li>
            <li>Form controls without labels</li>
            <li>Videos without captions</li>
            <li>Missing HTML language</li>
          </ul>

          <div className="info-note">
            <ShieldCheck size={19} />
            <span>
              These are selected automated checks, not a complete
              WCAG conformance audit.
            </span>
          </div>
        </div>
      </div>

      {result && <Results />}
    </>
  );

  // Upload page
  const UploadPage = () => (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">CONTENT MANAGEMENT</p>
          <h1>Upload Learning Material</h1>
          <p>
            Upload your educational content for accessibility analysis.
          </p>
        </div>
      </div>

      <div className="panel upload-panel">
        <div className="upload-icon">
          <Upload size={35} />
        </div>

        <h2>Upload Your Learning Material</h2>

        <p>
          Select an HTML, HTM or TXT file to analyze its accessibility.
        </p>

        <label className="upload-area">
          <Upload size={35} />

          <h3>
            {file ? file.name : "Choose a file or drag it here"}
          </h3>

          <span>
            Supported formats: HTML, HTM, TXT (Maximum 2 MB)
          </span>

          <input
            type="file"
            accept=".html,.htm,.txt"
            onChange={(e) => {
              const selectedFile = e.target.files?.[0];

              setFile(selectedFile || null);
              setError("");
            }}
          />
        </label>

        <button
          className="primary-button upload-submit"
          onClick={uploadFile}
          disabled={loading}
        >
          {loading ? "Uploading..." : "Upload and Analyze"}
        </button>

        {error && (
          <div className="error-message">{error}</div>
        )}
      </div>
    </>
  );

  // Analytics page
  const AnalyticsPage = () => {
    const totalIssues = historyData.reduce(
      (total, item) => total + Number(item.total_issues || 0),
      0
    );

    const highIssues = historyData.reduce(
      (total, item) => total + Number(item.high_issues || 0),
      0
    );

    const mediumIssues = historyData.reduce(
      (total, item) => total + Number(item.medium_issues || 0),
      0
    );

    const distribution = [
      ["High Severity", highIssues, "high-bar"],
      ["Medium Severity", mediumIssues, "medium-bar"]
    ];

    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">REPORTING</p>
            <h1>Accessibility Analytics</h1>
            <p>View statistics from all saved analyses.</p>
          </div>

          <button
            className="secondary-button"
            onClick={fetchHistory}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span>Total Analyses</span>
            <h2>{historyData.length}</h2>
          </div>

          <div className="stat-card">
            <span>Total Issues</span>
            <h2>{totalIssues}</h2>
          </div>

          <div className="stat-card">
            <span>High Severity Issues</span>
            <h2>{highIssues}</h2>
          </div>

          <div className="stat-card">
            <span>Medium Severity Issues</span>
            <h2>{mediumIssues}</h2>
          </div>
        </div>

        <div className="panel analytics-panel">
          <h3>Issue Distribution</h3>

          {historyData.length === 0 ? (
            <div className="empty-state">
              <BarChart3 size={45} />
              <h2>No analytics available yet</h2>
              <p>
                Analyze learning content to view your statistics.
              </p>
            </div>
          ) : (
            distribution.map(([label, value, className]) => (
              <div className="bar-row" key={label}>
                <div className="bar-label">
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>

                <div className="bar-track">
                  <div
                    className={className}
                    style={{
                      width: `${
                        totalIssues ? (value / totalIssues) * 100 : 0
                      }%`
                    }}
                  ></div>
                </div>
              </div>
            ))
          )}
        </div>
      </>
    );
  };

  // History page
  const HistoryPage = () => (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">SAVED RECORDS</p>
          <h1>Analysis History</h1>
          <p>
            View previously analyzed learning materials and their results.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={fetchHistory}
          disabled={historyLoading}
        >
          <RefreshCw size={18} />
          {historyLoading ? "Refreshing..." : "Refresh History"}
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">
            <FileText />
          </div>
          <span>Total Analyses</span>
          <h2>{historyData.length}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <AlertTriangle />
          </div>
          <span>Total Issues Found</span>
          <h2>
            {historyData.reduce(
              (total, item) =>
                total + Number(item.total_issues || 0),
              0
            )}
          </h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <ShieldCheck />
          </div>
          <span>Average Score</span>
          <h2>
            {historyData.length
              ? Math.round(
                  historyData.reduce(
                    (total, item) =>
                      total + Number(item.accessibility_score || 0),
                    0
                  ) / historyData.length
                ) + "%"
              : "--"}
          </h2>
        </div>
      </div>

      <div className="panel issue-panel">
        <div className="panel-heading">
          <div>
            <h3>Previously Analyzed Materials</h3>
            <p>Your saved analysis records</p>
          </div>
          <History size={23} />
        </div>

        {historyError && (
          <div className="error-message">{historyError}</div>
        )}

        {historyLoading ? (
          <p>Loading analysis history...</p>
        ) : historyData.length === 0 ? (
          <div className="empty-state">
            <FileText size={40} />
            <h3>No saved analyses yet</h3>
            <p>
              Analyze a learning material to create your first record.
            </p>
          </div>
        ) : (
          <div className="history-list">
            {historyData.map((item) => (
              <div className="issue-item" key={item.id}>
                <div className="issue-heading">
                  <FileText size={20} />
                  <strong>{item.filename}</strong>

                  <span className="severity medium">
                    {item.risk_level || "Unknown"} Risk
                  </span>
                </div>

                <div className="history-details">
                  <span>
                    Accessibility Score:
                    <strong> {item.accessibility_score}/100</strong>
                  </span>

                  <span>
                    Total Issues:
                    <strong> {item.total_issues}</strong>
                  </span>

                  <span>
                    High:
                    <strong> {item.high_issues}</strong>
                  </span>

                  <span>
                    Medium:
                    <strong> {item.medium_issues}</strong>
                  </span>

                  <span>Date: {item.created_at}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );

  // Main application
  return (
    <div className="app">
      <Sidebar />

      {menuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
        ></div>
      )}

      <main className="main-area">
        <Header />

        <div className="content-area">
          {activePage === "Dashboard" && <Dashboard />}

          {activePage === "Analyze Content" && <AnalyzePage />}

          {activePage === "Upload Material" && <UploadPage />}

          {activePage === "Analytics" && <AnalyticsPage />}

          {activePage === "History" && <HistoryPage />}
        </div>

        <footer>
          <span>© 2026 AccessAble</span>
          <span>
            AI-Powered Accessibility Analytics for Inclusive E-Learning
          </span>
        </footer>
      </main>
    </div>
  );
}

export default App;
