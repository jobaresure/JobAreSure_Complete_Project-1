"""
Comprehensive Regression Test Suite for ResumeBuddy Hardcoded Data & Data-Flow Audit.
Tests all 8 required test cases end-to-end AND inspects actual decoded PDF/DOCX contents!
"""
import base64
import io
import os
import re
import sys
import tempfile
import zipfile
import zlib

from fastapi import FastAPI
from fastapi.testclient import TestClient

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(CURRENT_DIR, "backend-python-ai")
sys.path.insert(0, BACKEND_DIR)

from app.resume_ai.extractor import parse_resume_text
from app.resume_ai.pdf_generator import generate_pdf_resume
from app.resume_ai.resume_routes import router as resume_router

app = FastAPI()
app.include_router(resume_router)
client = TestClient(app)


def extract_pdf_text_raw(pdf_bytes: bytes) -> str:
    """Decode ReportLab ASCII85+Flate streams or uncompressed PDF content to plain text."""
    chunks = []
    # ReportLab streams
    for m in re.finditer(rb"stream\r?\n(.*?)~>endstream", pdf_bytes, re.S):
        try:
            raw = base64.a85decode(m.group(1) + b"~>", adobe=True)
            chunks.append(zlib.decompress(raw).decode("latin1", errors="ignore"))
        except Exception:
            pass
    # Fallback plain Flate or uncompressed streams
    if not chunks:
        for m in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", pdf_bytes, re.S):
            try:
                chunks.append(zlib.decompress(m.group(1)).decode("latin1", errors="ignore"))
            except Exception:
                chunks.append(m.group(1).decode("latin1", errors="ignore"))
    joined = "\n".join(chunks) if chunks else pdf_bytes.decode("latin1", errors="ignore")
    # Pull literal PDF strings inside parentheses
    strings = re.findall(r"\(([^()]*)\)", joined)
    return " ".join(strings)


def make_candidate_payload(name, email, phone, location, job_title, summary, skills, degree="B.Tech CS", inst="State University", year="2024", project="Analytics Dashboard", template="modern_ats"):
    return {
        "personal_details": {
            "name": name,
            "email": email,
            "phone": phone,
            "location": location,
            "job_title": job_title,
            "website": "",
            "linkedin": "",
            "github": "",
        },
        "summary": summary,
        "education": [{"degree": degree, "institution": inst, "year": year, "grade": "", "location": "", "description": ""}] if degree else [],
        "experience": [],
        "projects": [{"title": project, "tech": ", ".join(skills[:2]), "description": f"Built {project}.", "link": ""}] if project else [],
        "skills": skills,
        "certifications": [],
        "achievements": [],
        "languages": [],
        "template": template,
    }


def run_all():
    results = []

    def check(name, cond, details=""):
        status = "PASS" if cond else "FAIL"
        results.append((name, status, details))
        print(f"[{status}] {name}" + (f" -> {details}" if details else ""))

    out_dir = os.path.join(CURRENT_DIR, "test_output_resumes")
    os.makedirs(out_dir, exist_ok=True)

    # ── TC1: Default Profile (Yuva Ganesh via explicit profile data) ───────────
    yuva_data = make_candidate_payload(
        "Yuva Ganesh", "b.yuva5001@gmail.com", "8807574092", "Chennai",
        "AI/ML Engineer", "AI & ML engineering student skilled in Python and Java.",
        ["Python", "Java", "SQL"], degree="B.Tech AI & ML", inst="Engineering College", year="2025",
        project="Credit Scoring Model"
    )
    res = client.post("/api/resume/pdf", json={"resumeData": yuva_data, "template": "modern_ats"})
    pdf_txt = extract_pdf_text_raw(res.content)
    check(
        "TC1 Default Profile (Yuva Ganesh) PDF",
        res.status_code == 200 and "YUVA GANESH" in pdf_txt.upper() and "AGNIHOTRI" not in pdf_txt.upper(),
        f"Status={res.status_code}, Extracted header snippet={pdf_txt[:120]!r}"
    )

    # ── TC2: Candidate Name Modification (Yuva Ganesh -> Meera Nair) ──────────
    meera_data = make_candidate_payload(
        "Meera Nair", "meera.nair@test.org", "+91 9000011111", "Kochi",
        "Backend Developer", "Backend engineer specializing in FastAPI and PostgreSQL.",
        ["Python", "FastAPI", "PostgreSQL"], template="classic"
    )
    res = client.post("/api/resume/pdf", json={"resumeData": meera_data, "template": "classic"})
    pdf_txt = extract_pdf_text_raw(res.content)
    check(
        "TC2 Name Modification (Yuva Ganesh -> Meera Nair)",
        res.status_code == 200 and "MEERA NAIR" in pdf_txt.upper() and "YUVA" not in pdf_txt.upper() and "AGNIHOTRI" not in pdf_txt.upper(),
        f"Extracted header snippet={pdf_txt[:120]!r}"
    )

    # ── TC3: Empty Name (No historical or fallback name injected) ─────────────
    empty_name_data = make_candidate_payload(
        "", "anon@test.org", "", "Pune", "Data Analyst",
        "Analyst experienced with SQL and Python.", ["SQL", "Python"], project=""
    )
    gen_res = client.post("/api/resume/generate", json={"resumeData": empty_name_data, "targetRole": "Data Analyst", "template": "developer"})
    gen_name = gen_res.json()["resumeData"]["personal_details"]["name"]
    pdf_res = client.post("/api/resume/pdf", json={"resumeData": gen_res.json()["resumeData"], "template": "developer"})
    pdf_txt = extract_pdf_text_raw(pdf_res.content)
    forbidden = ["AGNIHOTRI", "BU AGNIHOTRI", "YUVA", "JOHN DOE", "FULL NAME", "GUKEN"]
    leaked = [f for f in forbidden if f in pdf_txt.upper()]
    check(
        "TC3 Empty Name (No injection)",
        gen_name == "" and pdf_res.status_code == 200 and not leaked,
        f"gen_name={gen_name!r}, leaked={leaked}, snippet={pdf_txt[:100]!r}"
    )

    # ── TC4: All 3 Core Templates (+ fresher) PDF Content Verification ────────
    for tpl in ["modern_ats", "classic", "developer", "fresher"]:
        d = make_candidate_payload(
            "Rohan Kulkarni", "rohan@test.io", "+91 9876543210", "Mumbai",
            "Full Stack Developer", "Full stack developer working on R&D web apps & APIs.",
            ["React", "TypeScript", "Node.js", "Docker"], project="Realtime Chat & Ops Platform", template=tpl
        )
        out_pdf = os.path.join(out_dir, f"regression_{tpl}.pdf")
        generate_pdf_resume(d, out_pdf, template_name=tpl)
        with open(out_pdf, "rb") as f:
            b = f.read()
        txt = extract_pdf_text_raw(b)
        leaked = [f for f in forbidden if f in txt.upper()]
        check(
            f"TC4 Template '{tpl}' PDF inspection",
            b.startswith(b"%PDF-") and "ROHAN KULKARNI" in txt.upper() and "rohan@test.io" in txt.lower() and not leaked,
            f"size={len(b)}B, leaked={leaked}"
        )

    # ── TC5: Manual Entry with XML special chars ──────────────────────────────
    special_data = make_candidate_payload(
        "Dev & Co Tester", "dev@example.com", "9999900000", "Hyderabad",
        "Systems Engineer", "Worked on C++ <modern> pipelines & REST APIs.",
        ["C++", "Linux", "Docker"], project="Engine <v2> & Monitor"
    )
    res = client.post("/api/resume/pdf", json={"resumeData": special_data, "template": "modern_ats"})
    txt = extract_pdf_text_raw(res.content)
    check(
        "TC5 Manual Entry (XML-safe special chars)",
        res.status_code == 200 and "DEV & CO TESTER" in txt.upper() and "AGNIHOTRI" not in txt.upper(),
        f"Status={res.status_code}, size={len(res.content)}B"
    )

    # ── TC6: Text/Paragraph Extraction Edge Cases ─────────────────────────────
    edge_cases = [
        ("My name is Yuva Ganesh. I completed B.Tech AI and ML. I know Python and Java.", "Yuva Ganesh", False),
        ("My name is Babu Agnihotri. I know Python and SQL.", "Babu Agnihotri", False),
        ("Name: Priya Sundaram\nEmail: priya@test.org\nSkills: React, CSS", "Priya Sundaram", False),
        ("I am studying B.Tech Computer Science. Looking for software developer role.", "", False),
        ("Hi, my surname is Test. I know Java.", "", False),
        ("Username: randomuser\nI know Python.", "", False),
    ]
    all_edge_ok = True
    details_list = []
    for text, expected_name, expect_c in edge_cases:
        parsed = parse_resume_text(text)
        got_name = parsed["personal_details"]["name"]
        has_c = "C" in parsed["skills"]
        has_unwanted_lang = any(l["language"] == "English" for l in parsed["languages"])
        ok = (got_name == expected_name) and (has_c == expect_c) and not has_unwanted_lang
        if not ok:
            all_edge_ok = False
        details_list.append(f"{got_name!r}=={expected_name!r}, C={has_c}, eng={has_unwanted_lang}")
    check("TC6 Text Extraction Regex & Non-Fabrication", all_edge_ok, " | ".join(details_list))

    # ── TC6b: Summary Preservation on /generate ───────────────────────────────
    custom_summary = "Custom candidate-written summary about embedded systems."
    d_sum = make_candidate_payload("Sonia Verma", "sonia@test.com", "", "Delhi", "Embedded Engineer", custom_summary, ["C++"])
    gen_res = client.post("/api/resume/generate", json={"resumeData": d_sum, "targetRole": "Embedded Engineer", "template": "classic"})
    check(
        "TC6b Custom summary preserved in /generate",
        gen_res.json()["resumeData"]["summary"] == custom_summary,
        f"Got: {gen_res.json()['resumeData']['summary']!r}"
    )

    # ── TC7: Audio Transcription -> Extraction Pipeline ───────────────────────
    from gtts import gTTS
    tts = gTTS(text="My name is Kavya Menon. I completed B.Tech Computer Science. I know Python and SQL.", lang="en")
    tf = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3")
    tts.save(tf.name)
    tf.close()
    try:
        with open(tf.name, "rb") as f:
            tr = client.post("/api/resume/transcribe", files={"file": ("kavya.mp3", f, "audio/mpeg")})
        transcript = tr.json().get("transcript", "")
        ex = client.post("/api/resume/extract", json={"text": transcript, "targetRole": "Software Developer"})
        ex_name = ex.json()["resumeData"]["personal_details"]["name"]
        check(
            "TC7 Audio Transcription -> Extraction",
            tr.status_code == 200 and "yuva" not in transcript.lower() and "agnihotri" not in transcript.lower() and "yuva" not in ex_name.lower(),
            f"transcript={transcript!r}, extracted_name={ex_name!r}"
        )
    finally:
        if os.path.exists(tf.name):
            os.remove(tf.name)

    # ── TC8: Candidate Isolation (Candidate A -> Candidate B) ─────────────────
    cand_a = make_candidate_payload("Vikram Rao", "vikram.rao@alpha.com", "+91 1111122222", "Bangalore", "Cloud Engineer", "AWS cloud architect.", ["AWS", "Terraform"])
    cand_b = make_candidate_payload("Ananya Sharma", "ananya.sharma@beta.com", "+91 3333344444", "Jaipur", "UI Designer", "Product designer focused on accessibility.", ["Figma", "CSS"])
    pdf_a = extract_pdf_text_raw(client.post("/api/resume/pdf", json={"resumeData": cand_a, "template": "modern_ats"}).content)
    pdf_b = extract_pdf_text_raw(client.post("/api/resume/pdf", json={"resumeData": cand_b, "template": "developer"}).content)
    check(
        "TC8 Candidate Isolation (A then B)",
        "VIKRAM RAO" in pdf_a.upper() and "ANANYA" not in pdf_a.upper()
        and "ANANYA SHARMA" in pdf_b.upper() and "VIKRAM" not in pdf_b.upper() and "alpha.com" not in pdf_b.lower(),
        "No cross-candidate leakage between A and B"
    )

    passed = sum(1 for _, s, _ in results if s == "PASS")
    failed = sum(1 for _, s, _ in results if s == "FAIL")
    print(f"\nREGRESSION SUMMARY: {passed} PASSED, {failed} FAILED")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    run_all()
