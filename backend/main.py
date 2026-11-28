
from io import BytesIO
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from bs4 import BeautifulSoup
from pydantic import BaseModel

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle
)

from xml.sax.saxutils import escape

from ml_model import predict_risk
from database import (
    initialize_database,
    save_analysis,
    get_analysis_history
)

import os
import html


# --------------------------------------------------
# APPLICATION SETUP
# --------------------------------------------------

app = FastAPI(
    title="AccessAble API",
    description="AI-Powered Accessibility Analytics for Inclusive E-Learning",
    version="1.0"
)


@app.on_event("startup")
def startup_event():
    initialize_database()


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://accessable-learning.netlify.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# REQUEST MODEL
# --------------------------------------------------

class AnalyzeRequest(BaseModel):
    content: str
    filename: str = "pasted_content.html"


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to AccessAble API"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy"
    }


# --------------------------------------------------
# ACCESSIBILITY ANALYSIS
# --------------------------------------------------

def analyze_content(content):

    soup = BeautifulSoup(content, "html.parser")
    issues = []

    def add_issue(
        issue_type,
        severity,
        element,
        explanation,
        recommendation,
        wcag,
        corrected_code
    ):

        issues.append({
            "type": issue_type,
            "severity": severity,
            "element": str(element),
            "explanation": explanation,
            "recommendation": recommendation,
            "wcag_reference": wcag,
            "corrected_code": corrected_code
        })

    # 1. Images without alternative text
    for image in soup.find_all("img"):

        if not image.has_attr("alt") or not image.get("alt", "").strip():

            add_issue(
                "Missing Alt Text",
                "High",
                image,
                "Screen readers may not be able to communicate the information conveyed by this image.",
                "Add meaningful alternative text describing the image. Use alt='' for purely decorative images.",
                "WCAG 1.1.1 - Non-text Content",
                '<img src="image.jpg" alt="Description of the image">'
            )

    # 2. Missing H1 heading
    if not soup.find("h1"):

        add_issue(
            "Missing Main Heading",
            "Medium",
            "h1",
            "The page does not contain a main heading to introduce its primary content.",
            "Add a descriptive H1 heading that communicates the page's main topic.",
            "WCAG 2.4.6 - Headings and Labels",
            "<h1>Introduction to Computer Science</h1>"
        )

    # 3. Skipped heading levels
    heading_tags = soup.find_all(
        ["h1", "h2", "h3", "h4", "h5", "h6"]
    )

    previous_level = 0

    for heading in heading_tags:

        current_level = int(heading.name[1])

        if previous_level and current_level > previous_level + 1:

            add_issue(
                "Skipped Heading Level",
                "Medium",
                heading,
                "The heading hierarchy skips a level, which can make the document structure harder to understand.",
                "Use heading levels in a logical hierarchy without skipping levels.",
                "WCAG 1.3.1 - Info and Relationships",
                "<h1>Course</h1>\n<h2>Course Details</h2>\n<h3>Lessons</h3>"
            )

        previous_level = current_level

    # 4. Links without accessible names
    for link in soup.find_all("a"):

        link_text = link.get_text(strip=True)
        aria_label = link.get("aria-label", "").strip()
        title = link.get("title", "").strip()

        if not link_text and not aria_label and not title:

            add_issue(
                "Link Without Accessible Name",
                "High",
                link,
                "Users of screen readers may not understand the purpose of this link.",
                "Provide meaningful link text or an accessible label.",
                "WCAG 2.4.4 - Link Purpose (In Context)",
                '<a href="course.html">View Course Details</a>'
            )

    # 5. Buttons without accessible names
    for button in soup.find_all("button"):

        button_text = button.get_text(strip=True)
        aria_label = button.get("aria-label", "").strip()

        if not button_text and not aria_label:

            add_issue(
                "Button Without Accessible Name",
                "High",
                button,
                "Assistive technologies may not be able to identify what this button does.",
                "Add descriptive button text or an accessible label.",
                "WCAG 4.1.2 - Name, Role, Value",
                '<button type="button">Submit Assignment</button>'
            )

    # 6. Form controls without labels
    for control in soup.find_all(["input", "select", "textarea"]):

        if control.get("type") in ["hidden", "submit", "button", "reset"]:
            continue

        control_id = control.get("id")
        has_label = False

        if control_id:
            has_label = soup.find(
                "label",
                attrs={"for": control_id}
            ) is not None

        if control.find_parent("label"):
            has_label = True

        if control.get("aria-label") or control.get("aria-labelledby"):
            has_label = True

        if not has_label:

            add_issue(
                "Form Control Without Label",
                "High",
                control,
                "Users may not know what information they need to enter into this form field.",
                "Associate the input with a descriptive label using the for and id attributes.",
                "WCAG 1.3.1 and 4.1.2 - Labels and Name, Role, Value",
                '<label for="student-name">Student Name</label>\n<input id="student-name" type="text">'
            )

    # 7. Videos without captions
    for video in soup.find_all("video"):

        captions = video.find(
            "track",
            attrs={"kind": "captions"}
        )

        if not captions:

            add_issue(
                "Video Without Captions",
                "High",
                video,
                "People who cannot hear the audio may miss spoken information in the video.",
                "Provide synchronized captions for speech and relevant audio.",
                "WCAG 1.2.2 - Captions (Prerecorded)",
                '<video controls>\n  <source src="lesson.mp4" type="video/mp4">\n  <track kind="captions" src="captions.vtt" srclang="en" label="English" default>\n</video>'
            )

    # 8. Missing HTML language
    html_tag = soup.find("html")

    if html_tag and not html_tag.get("lang"):

        add_issue(
            "Missing HTML Language",
            "Medium",
            "<html>",
            "Screen readers may not correctly determine which language to use when reading the page.",
            "Add the correct language code to the HTML lang attribute.",
            "WCAG 3.1.1 - Language of Page",
            '<html lang="en">'
        )

    # --------------------------------------------------
    # CALCULATE RESULTS
    # --------------------------------------------------

    total_issues = len(issues)

    high_issues = sum(
        1 for issue in issues
        if issue["severity"] == "High"
    )

    medium_issues = sum(
        1 for issue in issues
        if issue["severity"] == "Medium"
    )

    accessibility_score = max(
        0,
        100 - (total_issues * 10)
    )

    number_images = len(soup.find_all("img"))
    number_links = len(soup.find_all("a"))

    number_form_controls = len(
        soup.find_all(["input", "select", "textarea"])
    )

    features = [
        total_issues,
        high_issues,
        medium_issues,
        number_images,
        number_links,
        number_form_controls
    ]

    ml_result = predict_risk(features)

    return {
        "accessibility_score": accessibility_score,
        "total_issues": total_issues,
        "high_issues": high_issues,
        "medium_issues": medium_issues,
        "issues": issues,
        "ml_analysis": ml_result
    }


# --------------------------------------------------
# ANALYZE PASTED CONTENT
# --------------------------------------------------

@app.post("/api/analyze")
def analyze(request: AnalyzeRequest):

    if not request.content.strip():

        raise HTTPException(
            status_code=400,
            detail="Content cannot be empty."
        )

    result = analyze_content(request.content)

    save_analysis(request.filename, result)

    return result


# --------------------------------------------------
# UPLOAD HTML OR TXT FILE
# --------------------------------------------------

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):

    filename = file.filename or "uploaded_file.html"

    allowed_extensions = [".html", ".htm", ".txt"]

    extension = os.path.splitext(filename)[1].lower()

    if extension not in allowed_extensions:

        raise HTTPException(
            status_code=400,
            detail="Only HTML, HTM and TXT files are supported."
        )

    file_content = await file.read()

    if len(file_content) > 2 * 1024 * 1024:

        raise HTTPException(
            status_code=400,
            detail="File size must not exceed 2 MB."
        )

    try:

        text_content = file_content.decode("utf-8")

    except UnicodeDecodeError:

        raise HTTPException(
            status_code=400,
            detail="Please upload a UTF-8 encoded file."
        )

    if not text_content.strip():

        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    # Convert plain text into HTML for analysis
    if extension == ".txt":

        safe_text = html.escape(text_content)

        text_content = (
            f"<html><body><p>{safe_text}</p></body></html>"
        )

    result = analyze_content(text_content)

    result["filename"] = filename

    save_analysis(filename, result)

    return result


# --------------------------------------------------
# ANALYSIS HISTORY
# --------------------------------------------------

@app.get("/api/history")
def analysis_history():

    return get_analysis_history()


# --------------------------------------------------
# GENERATE PDF ACCESSIBILITY REPORT
# --------------------------------------------------

@app.post("/api/report")
async def generate_pdf_report(data: dict):

    result = data.get("result", {})
    filename = data.get("filename", "uploaded_content.html")

    if not result:

        raise HTTPException(
            status_code=400,
            detail="No analysis result provided."
        )

    buffer = BytesIO()

    pdf = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=45,
        leftMargin=45,
        topMargin=45,
        bottomMargin=45
    )

    styles = getSampleStyleSheet()
    story = []

    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Title"],
        textColor=colors.HexColor("#263B80"),
        fontSize=20,
        spaceAfter=12
    )

    heading_style = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        textColor=colors.HexColor("#263B80"),
        spaceBefore=14,
        spaceAfter=8
    )

    # Code formatting style for HTML snippets
    code_style = ParagraphStyle(
        "HTMLCode",
        parent=styles["Normal"],
        fontName="Courier",
        fontSize=7,
        leading=9,
        textColor=colors.HexColor("#202020"),
        backColor=colors.HexColor("#F1F3F7"),
        borderColor=colors.HexColor("#D0D5DD"),
        borderWidth=0.5,
        borderPadding=6,
        spaceBefore=4,
        spaceAfter=8,
        wordWrap="CJK"
    )

    # Report title
    story.append(Paragraph(
        "AccessAble - Accessibility Analysis Report",
        title_style
    ))

    story.append(Paragraph(
        f"<b>File:</b> {escape(str(filename))}",
        styles["Normal"]
    ))

    story.append(Spacer(1, 12))

    # Summary values
    score = result.get("accessibility_score", 0)
    total = result.get("total_issues", 0)
    high = result.get("high_issues", 0)
    medium = result.get("medium_issues", 0)

    ml = result.get("ml_analysis", {})
    risk = ml.get("risk_level", "Not available")

    summary_data = [
        ["Accessibility Score", "Total Issues", "High", "Medium"],
        [f"{score}/100", str(total), str(high), str(medium)]
    ]

    summary_table = Table(
        summary_data,
        colWidths=[1.6 * inch] * 4
    )

    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#263B80")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor("#EEF1FA")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("PADDING", (0, 0), (-1, -1), 8),
    ]))

    story.append(summary_table)
    story.append(Spacer(1, 12))

    # ML prediction
    story.append(Paragraph(
        f"<b>ML Risk Prediction:</b> {escape(str(risk))}",
        styles["Normal"]
    ))

    story.append(Paragraph(
        "Note: The risk prediction is based on a demonstration "
        "machine-learning model. The accessibility score is an "
        "indicative project metric, not an official WCAG score.",
        styles["Italic"]
    ))

    story.append(Paragraph(
        "Detailed Findings",
        heading_style
    ))

    issues = result.get("issues", [])

    if not issues:

        story.append(Paragraph(
            "No accessibility issues were detected by the selected checks.",
            styles["Normal"]
        ))

    # --------------------------------------------------
    # INDIVIDUAL ISSUE DETAILS
    # --------------------------------------------------

    for index, issue in enumerate(issues, start=1):

        story.append(Paragraph(
            f"{index}. {escape(str(issue.get('type', 'Accessibility Issue')))}",
            styles["Heading3"]
        ))

        story.append(Paragraph(
            f"<b>Severity:</b> {escape(str(issue.get('severity', 'Not specified')))}",
            styles["Normal"]
        ))

        story.append(Paragraph(
            f"<b>Explanation:</b> {escape(str(issue.get('explanation', 'Not available')))}",
            styles["Normal"]
        ))

        story.append(Spacer(1, 5))

        story.append(Paragraph(
            f"<b>Recommendation:</b> {escape(str(issue.get('recommendation', 'Not available')))}",
            styles["Normal"]
        ))

        story.append(Paragraph(
            f"<b>WCAG Reference:</b> {escape(str(issue.get('wcag_reference', 'Not specified')))}",
            styles["Normal"]
        ))

        # Detected HTML
        element = issue.get("element", "")

        if element:

            story.append(Paragraph(
                "<b>Detected HTML:</b>",
                styles["Normal"]
            ))

            # Escape HTML tags so they appear as visible code
            detected_code = escape(str(element)[:1500])
            detected_code = detected_code.replace("\n", "<br/>")

            story.append(Paragraph(
                detected_code,
                code_style
            ))

        # Suggested corrected HTML
        corrected = issue.get("corrected_code", "")

        if corrected:

            story.append(Paragraph(
                "<b>Suggested Corrected HTML:</b>",
                styles["Normal"]
            ))

            # Escape HTML tags so they appear as visible code
            corrected_code = escape(str(corrected)[:1500])
            corrected_code = corrected_code.replace("\n", "<br/>")

            story.append(Paragraph(
                corrected_code,
                code_style
            ))

        story.append(Spacer(1, 12))

    # Report disclaimer
    story.append(Spacer(1, 10))

    story.append(Paragraph(
        "This report covers selected automated accessibility checks. "
        "It does not certify full WCAG compliance. Manual testing is also recommended.",
        styles["Italic"]
    ))

    # Build PDF
    pdf.build(story)

    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": 'attachment; filename="AccessAble_Report.pdf"'
        }
    )
