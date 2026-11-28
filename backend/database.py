import sqlite3
import json
from datetime import datetime

DATABASE_NAME = "accessable.db"


def get_connection():
    connection = sqlite3.connect(DATABASE_NAME)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS analysis_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            accessibility_score INTEGER,
            total_issues INTEGER,
            high_issues INTEGER,
            medium_issues INTEGER,
            risk_level TEXT,
            model_confidence REAL,
            issues TEXT,
            created_at TEXT
        )
    """)

    connection.commit()
    connection.close()


def save_analysis(filename, result):
    connection = get_connection()
    cursor = connection.cursor()

    ml_result = result.get("ml_analysis", {})

    cursor.execute("""
        INSERT INTO analysis_history (
            filename,
            accessibility_score,
            total_issues,
            high_issues,
            medium_issues,
            risk_level,
            model_confidence,
            issues,
            created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        filename,
        result.get("accessibility_score", 0),
        result.get("total_issues", 0),
        result.get("high_issues", 0),
        result.get("medium_issues", 0),
        ml_result.get("risk_level", "Unknown"),
        ml_result.get("model_confidence", 0),
        json.dumps(result.get("issues", [])),
        datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    ))

    connection.commit()
    connection.close()


def get_analysis_history():
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM analysis_history
        ORDER BY id DESC
    """)

    records = [dict(row) for row in cursor.fetchall()]

    connection.close()

    for record in records:
        record["issues"] = json.loads(record["issues"])

    return records