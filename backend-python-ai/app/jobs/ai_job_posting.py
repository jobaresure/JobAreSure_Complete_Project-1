import re
from typing import Dict, Any, List


def generate_structured_job_from_prompt(prompt: str, company_name: str = "") -> Dict[str, Any]:
    """Convert natural language recruiter prompt into structured job fields."""
    p_lower = prompt.lower()

    # Title Extraction
    title = "Software Engineer"
    title_match = re.search(r'(python|full stack|frontend|backend|data scientist|ai/ml|devops|react|node|java|product manager|ui/ux|qa|android)\s*(developer|engineer|architect|manager|designer|lead|intern)?', p_lower)
    if title_match:
        title = title_match.group(0).title()
    elif "need" in p_lower:
        match = re.search(r'need a ([\w\s]+?)(in|\,|for|\d|\.|$)', p_lower)
        if match:
            title = match.group(1).strip().title()

    # Experience Extraction
    exp_min, exp_max = None, None
    exp_match = re.search(r'(\d+)\s*(?:-|to)?\s*(\d+)?\s*(?:yrs|years|yr|experience|exp)', p_lower)
    if exp_match:
        exp_min = float(exp_match.group(1))
        exp_max = float(exp_match.group(2)) if exp_match.group(2) else exp_min + 2.0

    # Salary Extraction (Requires explicit salary unit or keyword to avoid fabricating from experience)
    sal_min, sal_max = None, None
    sal_match = re.search(r'(\d+)\s*(?:-|to)?\s*(\d+)?\s*(lpa|lakhs|lakh|k|ctc|inr|rs|per annum|\$)', p_lower)
    if not sal_match and "salary" in p_lower:
        sal_match = re.search(r'salary\s*(?:of|is|:)?\s*(\d+)\s*(?:-|to)?\s*(\d+)?', p_lower)

    if sal_match:
        val1 = int(sal_match.group(1))
        val2 = int(sal_match.group(2)) if sal_match.group(2) else val1 + 3
        unit = sal_match.group(3) if sal_match.lastindex and sal_match.lastindex >= 3 and sal_match.group(3) else ""
        if unit in ["lpa", "lakh", "lakhs"]:
            sal_min = val1 * 100000
            sal_max = val2 * 100000
        elif unit == "k":
            sal_min = val1 * 1000
            sal_max = val2 * 1000
        elif val1 < 100 and unit:  # e.g., 6-9 LPA
            sal_min = val1 * 100000
            sal_max = val2 * 100000
        else:
            sal_min = val1
            sal_max = val2

    # Work Mode
    work_mode = "full_time"
    if "remote" in p_lower:
        work_mode = "remote"
    elif "hybrid" in p_lower:
        work_mode = "hybrid"
    elif "part time" in p_lower or "part-time" in p_lower:
        work_mode = "part_time"

    # Location
    location = "Bengaluru, India"
    loc_match = re.search(r'in\s+([a-zA-Z\s]+)(?:,|\.|\s+with|\s+salary|\s+2|\d|$)', p_lower)
    if loc_match:
        loc = loc_match.group(1).strip().title()
        if len(loc) > 2 and loc.lower() not in ["hybrid", "remote", "full time"]:
            location = loc

    # Tech Skills
    common_skills = ["python", "javascript", "react", "sql", "java", "c++", "node.js", "fastapi", "django", "aws", "docker", "git", "rest api", "html/css"]
    extracted_skills = [s.capitalize() for s in common_skills if s in p_lower]

    exp_desc_str = f"• {exp_min}-{exp_max} years of practical software development experience.\n" if exp_min is not None else ""
    skills_desc_str = f"• Strong proficiency in {', '.join(extracted_skills[:3])}.\n" if extracted_skills else ""

    description = (
        f"We are seeking a talented {title} to join our growing team at {company_name or 'our organization'}.\n\n"
        f"Key Requirements:\n"
        f"{exp_desc_str}"
        f"{skills_desc_str}"
        f"• Proven track record of delivering clean, scalable, and well-tested code.\n"
        f"• Excellent collaboration and communication skills in a dynamic team environment.\n\n"
        f"Responsibilities:\n"
        f"• Architect, develop, and maintain robust production features.\n"
        f"• Participate in code reviews, sprint planning, and architectural discussions.\n"
        f"• Optimize application performance and ensure high availability."
    )

    req_exp_str = f"• Experience: {exp_min} - {exp_max} years\n" if exp_min is not None else "• Experience: Unspecified\n"
    req_skills_str = f"• Core Technical Skills: {', '.join(extracted_skills)}\n" if extracted_skills else ""

    requirements = (
        f"{req_exp_str}"
        f"{req_skills_str}"
        f"• Degree in Computer Science, IT, or equivalent practical experience."
    )

    return {
        "title": title,
        "description": description,
        "requirements": requirements,
        "skills": extracted_skills,
        "experience_min": exp_min,
        "experience_max": exp_max,
        "salary_min": sal_min,
        "salary_max": sal_max,
        "location": location,
        "employment_type": work_mode,
    }


def audit_job_quality(job_data: Dict[str, Any]) -> Dict[str, Any]:
    """Perform AI Quality Audit on recruiter job draft before publishing."""
    score = 100
    missing_fields = []
    warnings = []
    suggestions = []

    title = job_data.get("title", "").strip()
    description = job_data.get("description", "").strip()
    requirements = job_data.get("requirements", "").strip()
    skills = job_data.get("skills", [])
    sal_min = job_data.get("salary_min", 0)
    sal_max = job_data.get("salary_max", 0)
    location = job_data.get("location", "").strip()

    if not title or len(title) < 5:
        score -= 20
        missing_fields.append("Job Title")
        warnings.append("Job title is too short or missing.")
    
    if not description or len(description) < 50:
        score -= 25
        missing_fields.append("Detailed Description")
        warnings.append("Description is brief. Include responsibilities & team context.")
    else:
        suggestions.append("Good detailed job description.")

    if not skills:
        score -= 15
        missing_fields.append("Required Skills")
        warnings.append("No technical skills specified. Add at least 3 key skills.")

    if not location:
        score -= 10
        missing_fields.append("Location")
        warnings.append("Location is unspecified.")

    if not sal_min or not sal_max:
        score -= 15
        warnings.append("Salary range is omitted. Transparent salary boosts applicant response rate by 40%.")
        suggestions.append("Specify a competitive salary range.")

    # Discriminatory / Fee Risk check
    text_check = (description + " " + requirements).lower()
    if any(k in text_check for k in ["fee", "deposit", "payment", "registration charge"]):
        score -= 40
        warnings.append("CRITICAL RISK: Mentions fees or deposits, which violates platform trust guidelines.")

    grade = "A+" if score >= 90 else "A" if score >= 80 else "B" if score >= 65 else "C"

    return {
        "quality_score": max(score, 0),
        "grade": grade,
        "missing_fields": missing_fields,
        "warnings": warnings,
        "suggestions": suggestions,
        "is_ready_for_publish": score >= 65 and "CRITICAL RISK" not in " ".join(warnings)
    }
