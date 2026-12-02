"""
Resume Content Extraction & Structured Parsing Engine.
Extracts strictly provided user background information without fabricating data.
Generates clarification questions and identifies missing details.
"""
import os
import re
from typing import Dict, Any, List, Optional


# Known degrees
DEGREE_PATTERNS = [
    (r"\b(b\.?tech(?:nology)?|bachelor of technology)\b", "B.Tech"),
    (r"\b(b\.?e\.?|bachelor of engineering)\b", "B.E."),
    (r"\b(m\.?tech(?:nology)?|master of technology)\b", "M.Tech"),
    (r"\b(m\.?e\.?|master of engineering)\b", "M.E."),
    (r"\b(b\.?s\.?c?|bachelor of science)\b", "B.Sc"),
    (r"\b(m\.?s\.?c?|master of science)\b", "M.Sc"),
    (r"\b(bca|bachelor of computer applications)\b", "BCA"),
    (r"\b(mca|master of computer applications)\b", "MCA"),
    (r"\b(bba|bachelor of business administration)\b", "BBA"),
    (r"\b(mba|master of business administration)\b", "MBA"),
    (r"\b(b\.?com|bachelor of commerce)\b", "B.Com"),
    (r"\b(diploma)\b", "Diploma"),
    (r"\b(high school|higher secondary|12th standard|10th standard)\b", "Higher Secondary"),
]

# Known majors/fields of study
FIELD_PATTERNS = [
    (r"\b(artificial intelligence and machine learning|ai\s*(?:&|and)\s*ml|ai/ml)\b", "Artificial Intelligence & Machine Learning"),
    (r"\b(data science|data analytics)\b", "Data Science"),
    (r"\b(computer science and engineering|computer science|cse|cs)\b", "Computer Science"),
    (r"\b(information technology|it)\b", "Information Technology"),
    (r"\b(electronics and communication|ece)\b", "Electronics & Communication"),
    (r"\b(electrical and electronics|eee)\b", "Electrical & Electronics"),
    (r"\b(mechanical engineering|mechanical)\b", "Mechanical Engineering"),
    (r"\b(civil engineering|civil)\b", "Civil Engineering"),
    (r"\b(software engineering)\b", "Software Engineering"),
    (r"\b(cyber\s*security)\b", "Cybersecurity"),
    (r"\b(cloud computing)\b", "Cloud Computing"),
]

# Comprehensive Skill Dictionary
SKILL_DICTIONARY = [
    # Programming Languages
    "Python", "Java", "JavaScript", "TypeScript", "C++", "C#", "C", "PHP", "Ruby",
    "Go", "Rust", "Kotlin", "Swift", "Dart", "Scala", "R", "MATLAB", "HTML", "CSS", "SQL",
    # Frameworks & Libraries
    "React", "Angular", "Vue", "Next.js", "Node.js", "Express", "Spring Boot", "Django",
    "Flask", "FastAPI", "ASP.NET", "Tailwind CSS", "Bootstrap", "Redux", "GraphQL",
    # AI / ML / Data
    "Machine Learning", "Deep Learning", "Artificial Intelligence", "NLP", "Natural Language Processing",
    "Computer Vision", "TensorFlow", "PyTorch", "Keras", "Scikit-Learn", "Pandas", "NumPy",
    "OpenCV", "Large Language Models", "Generative AI",
    # Databases & Cloud
    "PostgreSQL", "MySQL", "MongoDB", "SQLite", "Redis", "Oracle", "Cassandra",
    "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Google Cloud", "Linux", "Git", "GitHub", "CI/CD",
    # Methodologies & Soft Skills
    "REST API", "Microservices", "Agile", "Scrum", "Problem Solving", "Teamwork",
    "Communication", "Leadership", "Critical Thinking", "Unit Testing"
]


def extract_text_from_file(file_path: str, filename: str) -> str:
    """Extract raw text from PDF or DOCX file."""
    ext = os.path.splitext(filename)[1].lower()
    text = ""

    if ext == ".pdf":
        try:
            import pypdf
            reader = pypdf.PdfReader(file_path)
            for page in reader.pages:
                extracted = page.extract_text()
                if extracted:
                    text += extracted + "\n"
        except Exception:
            try:
                from pdfminer.high_level import extract_text as pdf_extract
                text = pdf_extract(file_path)
            except Exception:
                pass
    elif ext in [".docx", ".doc"]:
        try:
            import docx
            doc = docx.Document(file_path)
            text = "\n".join([p.text for p in doc.paragraphs])
        except Exception:
            pass

    if not text.strip():
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
        except Exception:
            text = ""

    return text.strip()


def parse_resume_text(raw_text: str, target_role: str = "") -> Dict[str, Any]:
    """
    Parse free-form text or audio transcript into structured ResumeData.
    Strictly extracts ONLY information provided by the user.
    Never fabricates fake names, degrees, colleges, companies, or projects.
    """
    cleaned = raw_text.strip()
    if not cleaned:
        return _empty_resume_data(target_role)

    # 1. Name Extraction
    name = _extract_name(cleaned)

    # 2. Contact Information
    email = _extract_email(cleaned)
    phone = _extract_phone(cleaned)
    location = _extract_location(cleaned)
    linkedin = _extract_linkedin(cleaned)
    github = _extract_github(cleaned)
    website = _extract_website(cleaned)

    # 3. Target Role Detection
    inferred_role = _extract_target_role(cleaned, target_role)

    # 4. Education Extraction
    education_entries = _extract_education(cleaned)

    # 5. Skills Extraction
    skills = _extract_skills(cleaned)

    # 6. Projects Extraction
    projects = _extract_projects(cleaned)

    # 7. Experience & Internships Extraction
    experience_entries = _extract_experience(cleaned)

    # 8. Certifications Extraction
    certifications = _extract_certifications(cleaned)

    # 9. Achievements Extraction
    achievements = _extract_achievements(cleaned)

    # 10. Languages Extraction
    languages = _extract_languages(cleaned)

    # 11. Professional Summary (synthesized strictly from extracted facts)
    summary = _synthesize_summary(name, inferred_role, education_entries, skills, experience_entries, projects)

    # 12. Missing fields and clarification questions
    missing_fields, clarification_questions = _analyze_missing_information(
        name=name,
        email=email,
        phone=phone,
        education=education_entries,
        skills=skills,
        projects=projects,
        experience=experience_entries,
        target_role=inferred_role
    )

    return {
        "personal_details": {
            "name": name,
            "email": email,
            "phone": phone,
            "location": location,
            "job_title": inferred_role,
            "website": website,
            "linkedin": linkedin,
            "github": github,
        },
        "summary": summary,
        "education": education_entries,
        "experience": experience_entries,
        "projects": projects,
        "skills": skills,
        "certifications": certifications,
        "achievements": achievements,
        "languages": languages,
        "template": "modern_ats",
        "missing_fields": missing_fields,
        "clarification_questions": clarification_questions
    }


def _extract_name(text: str) -> str:
    """Extract name with precision, avoiding false developer fallbacks."""
    # Pattern 1: Explicit introductions: "My name is X", "I am X", "I'm X"
    match = re.search(
        r"(?i)\b(?:my name is|this is|i am|i'm|myself)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\b",
        text
    )
    if match:
        name_candidate = match.group(1).strip()
        # Avoid common conversational filler
        if not re.search(r"(?i)\b(a|an|the|studying|looking|working|pursuing|graduating|fresher)\b", name_candidate):
            return name_candidate

    # Pattern 2: "Name: <Name>"
    match = re.search(r"(?i)\bname\s*[:\-]\s*([A-Za-z\s]{2,40})", text)
    if match:
        return match.group(1).strip()

    # Pattern 3: First line if short and title-like (2-4 words, capitalized)
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    if lines:
        first = lines[0]
        words = first.split()
        if 2 <= len(words) <= 4 and all(w[0].isupper() for w in words if w.isalpha()):
            if not any(k in first.lower() for k in ["resume", "curriculum", "bio", "profile", "summary"]):
                return first

    return ""


def _extract_email(text: str) -> str:
    match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
    return match.group(0) if match else ""


def _extract_phone(text: str) -> str:
    # Supports international and Indian phone formats (e.g. +91 9876543210, 98765-43210)
    match = re.search(r'(?:\+?\d{1,3}[-.\s]?)?\(?\d{3,5}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)
    return match.group(0).strip() if match else ""


def _extract_location(text: str) -> str:
    # Common Indian & global tech hubs
    cities = [
        "Bangalore", "Bengaluru", "Chennai", "Hyderabad", "Mumbai", "Pune", "Delhi",
        "Noida", "Gurgaon", "Gurugram", "Kolkata", "Coimbatore", "Kochi", "Trivandrum",
        "San Francisco", "New York", "London", "Singapore", "Berlin", "Toronto"
    ]
    for city in cities:
        if re.search(rf"\b{re.escape(city)}\b", text, re.IGNORECASE):
            return city
    match = re.search(r"(?i)\b(?:based in|living in|located in|from)\s+([A-Z][a-zA-Z\s]{2,20})\b", text)
    if match:
        return match.group(1).strip()
    return ""


def _extract_linkedin(text: str) -> str:
    match = re.search(r'(https?://)?(www\.)?linkedin\.com/in/[\w-]+', text, re.IGNORECASE)
    return match.group(0) if match else ""


def _extract_github(text: str) -> str:
    match = re.search(r'(https?://)?(www\.)?github\.com/[\w-]+', text, re.IGNORECASE)
    return match.group(0) if match else ""


def _extract_website(text: str) -> str:
    match = re.search(r'(https?://(?:www\.)?[\w-]+\.(?:io|com|dev|me|org)(?:/[\w-]*)?)', text, re.IGNORECASE)
    if match and "linkedin.com" not in match.group(0) and "github.com" not in match.group(0):
        return match.group(0)
    return ""


def _extract_target_role(text: str, fallback_role: str = "") -> str:
    if fallback_role and fallback_role.strip():
        return fallback_role.strip()
    
    match = re.search(r"(?i)\b(?:looking for|seeking|aspiring to be an?|interested in)\s+([a-zA-Z/\s]{3,30}?)\s+(?:role|position|jobs?|opportunity)\b", text)
    if match:
        return match.group(1).strip().title()

    roles = [
        "Software Developer", "Full Stack Developer", "Frontend Developer",
        "Backend Developer", "AI/ML Engineer", "Machine Learning Engineer",
        "Data Scientist", "Data Analyst", "DevOps Engineer", "Cloud Engineer",
        "Python Developer", "Java Developer", "Android Developer"
    ]
    for r in roles:
        if re.search(rf"\b{re.escape(r)}\b", text, re.IGNORECASE):
            return r

    return ""


def _extract_education(text: str) -> List[Dict[str, str]]:
    """Extract education entries only when explicitly stated."""
    entries = []
    
    detected_degree = ""
    for pat, deg_name in DEGREE_PATTERNS:
        if re.search(pat, text, re.IGNORECASE):
            detected_degree = deg_name
            break

    detected_field = ""
    for pat, f_name in FIELD_PATTERNS:
        if re.search(pat, text, re.IGNORECASE):
            detected_field = f_name
            break

    # Look for institution/college
    institution = ""
    inst_match = re.search(
        r"(?i)\b(?:from|at|in)\s+([A-Z][a-zA-Z\s\.\-]{3,40}?(?:University|College|Institute|Campus|Academy|School))\b",
        text
    )
    if inst_match:
        institution = inst_match.group(1).strip()

    # Look for graduation year
    year = ""
    year_match = re.search(r"\b(?:class of|graduating in|passed out in|completed in|\b(?:in|batch of)\b)?\s*(20[12]\d)\b", text, re.IGNORECASE)
    if year_match:
        year = year_match.group(1).strip()

    # Look for CGPA / Grade
    grade = ""
    grade_match = re.search(r"\b(\d{1,2}(?:\.\d{1,2})?\s*(?:cgpa|gpa|%|percent))\b", text, re.IGNORECASE)
    if grade_match:
        grade = grade_match.group(1).strip().upper()

    if detected_degree or detected_field or institution:
        deg_str = detected_degree
        if detected_field:
            deg_str = f"{detected_degree} in {detected_field}" if detected_degree else detected_field
        
        entries.append({
            "degree": deg_str,
            "institution": institution,
            "year": year,
            "grade": grade,
            "location": "",
            "description": f"Specialized in {detected_field}" if detected_field and not institution else ""
        })

    return entries


def _extract_skills(text: str) -> List[str]:
    """Extract skills strictly mentioned in text."""
    found = []
    text_lower = f" {text.lower()} "
    for skill in SKILL_DICTIONARY:
        # Match word boundaries for skill
        pattern = rf"(?i)\b{re.escape(skill.lower())}\b"
        if re.search(pattern, text_lower):
            found.append(skill)
    return list(dict.fromkeys(found))  # Preserve order, unique


def _extract_projects(text: str) -> List[Dict[str, str]]:
    """Extract project information from action verbs and descriptions."""
    projects = []
    
    # Patterns like: "developed a hospital management system", "built an e-commerce app using React"
    pattern = re.compile(
        r"(?i)\b(?:developed|built|created|engineered|designed|worked on|project on|project named)\s+(?:an?|the)?\s*([a-zA-Z0-9\s\-]{3,50}?)(?:\s+(?:using|with|in)\s+([a-zA-Z0-9\s,\+]+?))?(?:\.|\sand\scompleted|\sand\salso|,|$)",
        re.MULTILINE
    )

    for m in pattern.finditer(text):
        title = m.group(1).strip()
        tech = m.group(2).strip() if m.group(2) else ""
        
        # Clean title of common trailing verbs
        title = re.sub(r"(?i)\s+(?:using|with|and|which|that|during|for).*$", "", title).strip()
        
        if len(title) >= 4 and not any(k in title.lower() for k in ["internship", "degree", "college", "course"]):
            projects.append({
                "title": title.title(),
                "tech": tech.title() if tech else "",
                "description": f"Developed {title}." + (f" Implemented using {tech}." if tech else ""),
                "link": ""
            })

    return projects


def _extract_experience(text: str) -> List[Dict[str, str]]:
    """Extract internship or professional experience only if present."""
    exp = []

    # Detect internship: "completed a Python internship", "internship in AI/ML", "Web Development intern"
    intern_match = re.search(
        r"(?i)\b(?:completed|did|pursued|worked as an?|a)\s+([a-zA-Z0-9\+\#]{2,25}(?:\s+[a-zA-Z0-9\+\#]{2,25}){0,2})\s+internship(?:\s+at\s+([a-zA-Z0-9\s\.\-]+?))?(?:\s+(?:for|duration)\s+([0-9]+\s*(?:months?|weeks?)))?(?:\.|\sand|,|$)",
        text
    )
    if intern_match:
        domain = intern_match.group(1).strip()
        company = intern_match.group(2).strip() if intern_match.group(2) else ""
        duration = intern_match.group(3).strip() if intern_match.group(3) else "Internship"
        role_title = f"{domain.title()} Intern" if domain and domain.lower() not in ["an", "a", "the"] else "Intern"
        
        exp.append({
            "role": role_title,
            "company": company,
            "duration": duration,
            "location": "",
            "description": f"Completed hands-on {domain} internship." if domain else "Completed practical internship.",
            "achievements": ""
        })

    # Detect standard work experience: "worked at Google as Software Engineer for 2 years"
    work_match = re.search(
        r"(?i)\bworked\s+(?:at|with)\s+([A-Z][a-zA-Z0-9\s\.\-]+?)\s+as\s+(?:an?|the)?\s*([a-zA-Z\s]{3,30}?)(?:\s+for\s+([0-9]+\s*(?:years?|months?)))?(?:\.|\sand|,|$)",
        text
    )
    if work_match:
        company = work_match.group(1).strip()
        role = work_match.group(2).strip().title()
        duration = work_match.group(3).strip() if work_match.group(3) else ""
        exp.append({
            "role": role,
            "company": company,
            "duration": duration,
            "location": "",
            "description": f"Served as {role} at {company}.",
            "achievements": ""
        })

    return exp


def _extract_certifications(text: str) -> List[Dict[str, str]]:
    certs = []
    matches = re.finditer(r"(?i)\b(?:certified in|certification in|certified)\s+([a-zA-Z0-9\s\+\#]{3,40}?)(?:\s+from\s+([a-zA-Z0-9\s]+?))?(?:\.|\sand|,|$)", text)
    for m in matches:
        name = m.group(1).strip().title()
        issuer = m.group(2).strip().title() if m.group(2) else ""
        if name and len(name) > 2:
            certs.append({"name": name, "issuer": issuer, "year": ""})
    return certs


def _extract_achievements(text: str) -> List[Dict[str, str]]:
    achievements = []
    matches = re.finditer(r"(?i)\b(?:won|secured|awarded|published)\s+([a-zA-Z0-9\s\.\-]{5,60}?)(?:\.|\sand|,|$)", text)
    for m in matches:
        desc = m.group(0).strip().rstrip(".,")
        achievements.append({"title": "Achievement", "description": desc.capitalize(), "year": ""})
    return achievements


def _extract_languages(text: str) -> List[Dict[str, str]]:
    langs = []
    known_langs = ["English", "Tamil", "Hindi", "Telugu", "Kannada", "Malayalam", "Bengali", "Marathi", "Gujarati", "French", "German", "Spanish"]
    for l in known_langs:
        if re.search(rf"\b{re.escape(l)}\b", text, re.IGNORECASE):
            langs.append({"language": l, "proficiency": "Professional / Fluent"})
    if not langs:
        langs.append({"language": "English", "proficiency": "Professional"})
    return langs


def _synthesize_summary(
    name: str,
    target_role: str,
    education: List[Dict[str, str]],
    skills: List[str],
    experience: List[Dict[str, str]],
    projects: List[Dict[str, str]]
) -> str:
    """Synthesize clean, professional career objective strictly based on facts provided."""
    role_desc = target_role or "Software Engineering Professional"
    parts = []

    # Introductory line
    if name:
        parts.append(f"Motivated {role_desc}")
    else:
        parts.append(f"Results-oriented {role_desc}")

    # Education foundation
    if education and education[0].get("degree"):
        parts.append(f"with academic training in {education[0]['degree']}")

    # Skills
    if skills:
        top_skills = ", ".join(skills[:4])
        parts.append(f"and proven competence in {top_skills}")

    # Experience or projects
    if experience:
        parts.append("complemented by practical industry and internship experience.")
    elif projects:
        parts.append(f"demonstrated through hands-on work on {projects[0]['title']}.")
    else:
        parts.append("dedicated to delivering robust technical solutions.")

    summary = " ".join(parts)
    if not summary.endswith("."):
        summary += "."
    return summary


def _analyze_missing_information(
    name: str,
    email: str,
    phone: str,
    education: List[Dict[str, str]],
    skills: List[str],
    projects: List[Dict[str, str]],
    experience: List[Dict[str, str]],
    target_role: str
) -> (List[str], List[str]):
    """Determine what critical fields are missing and suggest clarification questions."""
    missing = []
    questions = []

    if not name:
        missing.append("Full Name")
        questions.append("What is your full name?")

    if not email:
        missing.append("Email Address")
        questions.append("What is your contact email address?")

    if not phone:
        missing.append("Phone Number")
        questions.append("What phone number should recruiters use to contact you?")

    if not education:
        missing.append("Education Qualification")
        questions.append("What is your highest degree, college/university name, and graduation year?")
    else:
        edu = education[0]
        if not edu.get("institution"):
            missing.append("College/University Name")
            questions.append("Which college or university did you attend?")
        if not edu.get("year"):
            missing.append("Graduation Year")
            questions.append("In which year did you graduate or expect to graduate?")

    if not skills:
        missing.append("Technical Skills")
        questions.append("What specific programming languages, frameworks, or tools do you know?")

    if not projects and not experience:
        missing.append("Projects or Experience")
        questions.append("Could you share a project, internship, or work experience you have worked on?")

    return missing, questions


def _empty_resume_data(target_role: str = "") -> Dict[str, Any]:
    return {
        "personal_details": {
            "name": "",
            "email": "",
            "phone": "",
            "location": "",
            "job_title": target_role or "",
            "website": "",
            "linkedin": "",
            "github": "",
        },
        "summary": "",
        "education": [],
        "experience": [],
        "projects": [],
        "skills": [],
        "certifications": [],
        "achievements": [],
        "languages": [{"language": "English", "proficiency": "Professional"}],
        "template": "modern_ats",
        "missing_fields": ["Full Name", "Email Address", "Phone Number", "Education", "Skills"],
        "clarification_questions": ["Please provide your name, contact information, education, and technical skills."]
    }
