"""
AI Resume Generator & Tailoring Engine.
Provides algorithmic and AI-enhanced features for resume creation, polishing, ATS analysis, and job tailoring.
"""
import re
from typing import Dict, Any, List, Optional


def generate_profile_summary(name: str, education: str, experience_years: Optional[float],
                              skills: list, preferred_sector: str, target_job_title: str = "") -> str:
    if experience_years and experience_years > 0:
        exp_val = int(experience_years) if isinstance(experience_years, float) and experience_years.is_integer() else experience_years
        exp_desc = f"with {exp_val} year{'s' if exp_val != 1 else ''} of hands-on experience"
    else:
        exp_desc = "with a solid foundational background"

    skill_str = ", ".join(skills[:4]) if skills else "core industry skills"
    role_str = target_job_title.strip() or f"{preferred_sector or 'career'} aspirant"
    
    return (
        f"Results-driven {role_str} {exp_desc}. "
        f"Holds qualifications in {education or 'relevant field'} with expertise in {skill_str}. "
        f"Committed to delivering high quality work, solving problems, and contributing effectively to team goals."
    )



def polish_resume_content(section: str, content: str, target_job_title: str = "", context: Dict[str, Any] = None) -> Dict[str, str]:
    """Polish section content with AI action verbs and ATS relevance."""
    original = content.strip()
    if not original:
        return {"original": "", "polished": ""}

    polished = original

    if section == "summary":
        # Add strong impact statement and clean up passive language
        polished = re.sub(r'\b(i am|i have|responsible for)\b', 'Demonstrated expertise in', original, flags=re.IGNORECASE)
        if not polished.endswith('.'):
            polished += '.'
        polished = f"Dedicated and detail-oriented professional. {polished} Focused on leveraging skills to drive measurable business impact."

    elif section == "experience" or section == "project":
        # Ensure bullet points start with strong action verbs
        action_verbs = ["Architected", "Engineered", "Implemented", "Spearheaded", "Optimized", "Streamlined", "Delivered"]
        verb = action_verbs[hash(original) % len(action_verbs)]
        
        lines = original.split("\n")
        polished_lines = []
        for line in lines:
            line_str = line.strip().lstrip("•- ")
            if line_str:
                if not any(line_str.startswith(v) for v in action_verbs):
                    line_str = f"{verb} {line_str[0].lower() + line_str[1:] if len(line_str) > 1 else line_str}"
                if not line_str.endswith('.'):
                    line_str += '.'
                polished_lines.append(f"• {line_str}")
        polished = "\n".join(polished_lines)

    else:
        polished = f"Optimized: {original}"

    return {
        "original": original,
        "polished": polished
    }


def score_resume(resume_data: dict, preferred_sector: Optional[str] = None) -> dict:
    """Score the resume and return comprehensive ATS audit breakdown."""
    score = 0
    strengths = []
    improvements = []
    missing_keywords = []
    formatting_issues = []

    # Personal info check (20 pts)
    pi = resume_data.get("personal_details", resume_data.get("personal_info", {}))
    filled_pi = [k for k in ["name", "email", "phone", "location"] if pi.get(k)]
    score += len(filled_pi) * 5
    if len(filled_pi) == 4:
        strengths.append("Complete contact details provided (Name, Email, Phone, Location).")
    else:
        improvements.append("Complete all core contact details (Phone, Email, Location).")

    # Summary check (10 pts)
    summary = resume_data.get("summary", "")
    if summary and len(summary) >= 30:
        score += 10
        strengths.append("Strong professional summary defined.")
    else:
        improvements.append("Add a comprehensive 2-3 sentence professional summary.")

    # Experience check (25 pts)
    exp = resume_data.get("experience", [])
    if exp:
        score += 25
        strengths.append(f"Work experience section contains {len(exp)} entry/entries.")
    else:
        improvements.append("Add work experience or internships with bullet points.")

    # Education check (15 pts)
    edu = resume_data.get("education", [])
    if edu:
        score += 15
        strengths.append("Education details included.")
    else:
        improvements.append("Add formal education or degree qualifications.")

    # Skills check (15 pts)
    skills = resume_data.get("skills", [])
    if len(skills) >= 5:
        score += 15
        strengths.append(f"Good range of skills listed ({len(skills)} skills).")
    elif skills:
        score += int(len(skills) * 3)
        improvements.append("Expand skills list to at least 5-8 relevant technical and soft skills.")
    else:
        improvements.append("Include technical and domain-specific skills.")

    # Projects / Certifications check (15 pts)
    proj = resume_data.get("projects", [])
    certs = resume_data.get("certifications", [])
    if proj:
        score += 10
        strengths.append("Projects section showcases hands-on experience.")
    if certs:
        score += 5
        strengths.append("Certifications add credibility.")
    if not proj and not certs:
        improvements.append("Add projects or certifications to stand out from other candidates.")

    # Industry / ATS missing keywords check
    tech_keywords = ["Git", "REST API", "SQL", "Agile", "Problem Solving", "CI/CD", "Docker"]
    user_skills_lower = [s.lower() for s in skills]
    for kw in tech_keywords:
        if kw.lower() not in user_skills_lower:
            missing_keywords.append(kw)

    grade = "A" if score >= 85 else "B" if score >= 70 else "C" if score >= 50 else "D"

    return {
        "score": min(score, 100),
        "grade": grade,
        "strengths": strengths,
        "improvements": improvements,
        "missing_keywords": missing_keywords[:5],
        "formatting_issues": formatting_issues,
        "suggestions": improvements[:6]
    }


def tailor_resume_for_job(resume_data: dict, job_title: str, job_description: str) -> dict:
    """Analyze resume against target job description and provide tailored insights."""
    skills = resume_data.get("skills", [])
    user_skills_lower = set([s.lower() for s in skills])

    # Extract keywords from job description
    jd_words = re.findall(r'\b[a-zA-Z]{3,}\b', job_description.lower())
    stop_words = {"the", "and", "for", "with", "this", "that", "from", "have", "will", "are", "you", "your", "our", "work", "team"}
    jd_keywords = [w for w in jd_words if w not in stop_words]

    matched_skills = [s for s in skills if s.lower() in jd_words]
    
    # Common tech/domain keywords to check missing
    common_targets = ["python", "javascript", "react", "sql", "api", "docker", "aws", "agile", "testing", "git", "linux"]
    missing = [kw.title() for kw in common_targets if kw in jd_words and kw not in user_skills_lower]

    match_score = min(75 + len(matched_skills) * 5, 95) if matched_skills else 60

    tailored_summary = (
        f"Targeted professional aiming for the {job_title or 'Target'} position. "
        f"Proficient in {', '.join(matched_skills[:3]) if matched_skills else 'core industry skills'}. "
        f"Brings strong experience in project execution and quality delivery aligned with company objectives."
    )

    return {
        "match_score": match_score,
        "matched_skills": matched_skills if matched_skills else skills[:3],
        "missing_keywords": missing[:5],
        "tailored_summary": tailored_summary,
        "recommendations": [
            f"Highlight your experience in {matched_skills[0]}" if matched_skills else "Add relevant core skills",
            "Consider adding missing keywords to your skills section if applicable",
            "Align project bullet points with key requirements in the job description"
        ]
    }
