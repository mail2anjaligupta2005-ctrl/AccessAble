# AccessAble
### AI-Powered Accessibility Analytics for Inclusive E-Learning

## About the Project
AccessAble is a web-based application designed to identify common accessibility issues in educational websites and online learning materials. It aims to make digital education more accessible and inclusive, especially for people with disabilities.

Users can paste HTML code or upload HTML/TXT files to analyse accessibility problems and receive recommendations for improvement.

## Objectives
- Identify common accessibility issues in HTML content.
- Improve accessibility in online learning materials.
- Provide recommendations and relevant WCAG references.
- Predict accessibility risk levels using Machine Learning.
- Generate downloadable PDF analysis reports.

## Key Features
- HTML content analysis.
- HTML and TXT file upload.
- Accessibility issue detection.
- Severity classification.
- WCAG guideline references.
- Machine Learning-based risk prediction.
- Analysis history and analytics.
- PDF report generation.

## Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Python | Backend processing |
| FastAPI | API development |
| BeautifulSoup | HTML analysis |
| Scikit-learn | Machine Learning |
| Random Forest | Risk prediction |
| NumPy | Numerical processing |
| SQLite | Database |
| ReportLab | PDF generation |

## Project Workflow
1. User enters HTML code or uploads a file.
2. The backend analyses the HTML content.
3. BeautifulSoup detects selected accessibility issues.
4. The ML model predicts the accessibility risk level.
5. Results and recommendations are displayed.
6. Analysis history is stored and PDF reports can be downloaded.

## Project Structure

```text
AccessAble/
│
├── backend/
│   ├── main.py
│   ├── ml_model.py
│   ├── database.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## How to Run the Project

### Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the backend:

```bash
python -m uvicorn main:app --reload
```

Backend URL: `http://127.0.0.1:8000`

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## Future Enhancements
- Add more WCAG accessibility checks.
- Train and validate the ML model using real-world datasets.
- Add user authentication.
- Support additional document formats.
- Deploy the application online.

## Conclusion
AccessAble helps developers and educators identify common accessibility barriers and improve digital learning materials. It aims to support a more inclusive and accessible online education environment.

---

**Project Name:** AccessAble  
**Project Type:** Final Year Academic Project  
**Domain:** Artificial Intelligence, Machine Learning and Web Development
