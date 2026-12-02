"""
PDF Resume Generator using ReportLab.
Supports multiple visual templates: modern_ats, classic, developer, fresher.
"""
import os
from typing import Optional, Dict, Any
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, HRFlowable
)
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT

# Color Palettes per Template
PALETTES = {
    "modern_ats": {
        "primary": colors.HexColor("#0f172a"),
        "secondary": colors.HexColor("#2563eb"),
        "text": colors.HexColor("#334155"),
        "line": colors.HexColor("#e2e8f0"),
    },
    "classic": {
        "primary": colors.HexColor("#1e293b"),
        "secondary": colors.HexColor("#475569"),
        "text": colors.HexColor("#1f2937"),
        "line": colors.HexColor("#cbd5e1"),
    },
    "developer": {
        "primary": colors.HexColor("#0369a1"),
        "secondary": colors.HexColor("#0284c7"),
        "text": colors.HexColor("#334155"),
        "line": colors.HexColor("#bae6fd"),
    },
    "fresher": {
        "primary": colors.HexColor("#047857"),
        "secondary": colors.HexColor("#059669"),
        "text": colors.HexColor("#374151"),
        "line": colors.HexColor("#a7f3d0"),
    },
}


def generate_pdf_resume(resume_data: Dict[str, Any], output_path: str, template_name: str = "modern_ats") -> str:
    """Generate a high-quality PDF resume based on normalized resume_data dict."""
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    palette = PALETTES.get(template_name, PALETTES["modern_ats"])

    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=15*mm,
        leftMargin=15*mm,
        topMargin=15*mm,
        bottomMargin=15*mm,
    )

    story = []

    pi = resume_data.get("personal_details", resume_data.get("personal_info", {}))
    name = pi.get("name", "Full Name") or "Full Name"
    email = pi.get("email", "") or ""
    phone = pi.get("phone", "") or ""
    location = pi.get("location", "") or ""
    job_title = pi.get("job_title", "") or ""
    linkedin = pi.get("linkedin", "") or ""
    github = pi.get("github", "") or ""
    website = pi.get("website", "") or ""

    # ── Header ────────────────────────────────────────────────────────────────
    name_style = ParagraphStyle(
        "HeaderName",
        fontSize=22,
        textColor=palette["primary"],
        spaceAfter=2,
        fontName="Helvetica-Bold",
        alignment=TA_CENTER if template_name in ["classic", "fresher"] else TA_LEFT
    )
    title_style = ParagraphStyle(
        "HeaderTitle",
        fontSize=12,
        textColor=palette["secondary"],
        spaceAfter=6,
        fontName="Helvetica-Bold",
        alignment=TA_CENTER if template_name in ["classic", "fresher"] else TA_LEFT
    )
    contact_style = ParagraphStyle(
        "HeaderContact",
        fontSize=9,
        textColor=palette["text"],
        spaceAfter=6,
        fontName="Helvetica",
        alignment=TA_CENTER if template_name in ["classic", "fresher"] else TA_LEFT
    )

    story.append(Paragraph(name.upper(), name_style))
    if job_title:
        story.append(Paragraph(job_title, title_style))

    contact_bits = [b for b in [email, phone, location, website, linkedin, github] if b]
    if contact_bits:
        story.append(Paragraph(" | ".join(contact_bits), contact_style))

    story.append(HRFlowable(width="100%", thickness=2, color=palette["secondary"], spaceAfter=10))

    # Reusable section styles
    section_style = ParagraphStyle(
        "SecHeader",
        fontSize=11,
        textColor=palette["secondary"],
        spaceBefore=8,
        spaceAfter=4,
        fontName="Helvetica-Bold"
    )
    body_style = ParagraphStyle(
        "BodyText",
        fontSize=9.5,
        textColor=palette["text"],
        spaceAfter=3,
        fontName="Helvetica",
        leading=14
    )
    bullet_style = ParagraphStyle(
        "BulletText",
        fontSize=9.5,
        textColor=palette["text"],
        spaceAfter=2,
        fontName="Helvetica",
        leftIndent=12,
        leading=14
    )

    def add_section_header(title: str):
        story.append(Paragraph(title.upper(), section_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=palette["line"], spaceAfter=6))

    # ── Summary ───────────────────────────────────────────────────────────────
    summary = resume_data.get("summary", "")
    if summary:
        add_section_header("Professional Summary")
        story.append(Paragraph(summary, body_style))

    # ── Experience ────────────────────────────────────────────────────────────
    experience = resume_data.get("experience", [])
    if experience:
        add_section_header("Work Experience")
        for exp in experience:
            role = exp.get("role", "")
            company = exp.get("company", "")
            duration = exp.get("duration", "")
            loc = exp.get("location", "")
            desc = exp.get("description", "")
            achievements = exp.get("achievements", "")

            header_line = f"<b>{role}</b>" + (f" — {company}" if company else "")
            if duration:
                header_line += f" <i>({duration})</i>"
            if loc:
                header_line += f" | {loc}"
            story.append(Paragraph(header_line, body_style))

            if desc:
                for line in desc.split("\n"):
                    if line.strip():
                        story.append(Paragraph(f"• {line.strip()}", bullet_style))
            if achievements:
                story.append(Paragraph(f"<b>Key Achievement:</b> {achievements}", bullet_style))
            story.append(Spacer(1, 4))

    # ── Education ─────────────────────────────────────────────────────────────
    education = resume_data.get("education", [])
    if education:
        add_section_header("Education")
        for edu in education:
            degree = edu.get("degree", "")
            inst = edu.get("institution", "")
            year = edu.get("year", "")
            grade = edu.get("grade", "")
            line = f"<b>{degree}</b>" + (f" — {inst}" if inst else "")
            if year:
                line += f" ({year})"
            if grade:
                line += f" | Grade: {grade}"
            story.append(Paragraph(line, body_style))

    # ── Projects ──────────────────────────────────────────────────────────────
    projects = resume_data.get("projects", [])
    if projects:
        add_section_header("Key Projects")
        for proj in projects:
            title = proj.get("title", "")
            tech = proj.get("tech", "")
            desc = proj.get("description", "")
            link = proj.get("link", "")

            line = f"<b>{title}</b>" + (f" | <i>Tech: {tech}</i>" if tech else "")
            if link:
                line += f" ({link})"
            story.append(Paragraph(line, body_style))
            if desc:
                story.append(Paragraph(f"• {desc}", bullet_style))
            story.append(Spacer(1, 3))

    # ── Skills ────────────────────────────────────────────────────────────────
    skills = resume_data.get("skills", [])
    if skills:
        add_section_header("Skills & Expertise")
        story.append(Paragraph(" • ".join(skills), body_style))

    # ── Certifications ────────────────────────────────────────────────────────
    certifications = resume_data.get("certifications", [])
    if certifications:
        add_section_header("Certifications")
        for cert in certifications:
            name_c = cert.get("name", "")
            issuer = cert.get("issuer", "")
            year_c = cert.get("year", "")
            line = f"• <b>{name_c}</b>" + (f" — {issuer}" if issuer else "") + (f" ({year_c})" if year_c else "")
            story.append(Paragraph(line, bullet_style))

    # ── Achievements ──────────────────────────────────────────────────────────
    achievements = resume_data.get("achievements", [])
    if achievements:
        add_section_header("Honors & Achievements")
        for ach in achievements:
            title = ach.get("title", "")
            desc = ach.get("description", "")
            yr = ach.get("year", "")
            line = f"• <b>{title}</b>" + (f" ({yr})" if yr else "") + (f": {desc}" if desc else "")
            story.append(Paragraph(line, bullet_style))

    # ── Languages ─────────────────────────────────────────────────────────────
    languages = resume_data.get("languages", [])
    if languages:
        add_section_header("Languages")
        lang_str = ", ".join([f"{l.get('language')} ({l.get('proficiency')})" if l.get('proficiency') else l.get('language') for l in languages if l.get('language')])
        if lang_str:
            story.append(Paragraph(lang_str, body_style))

    doc.build(story)
    return output_path
