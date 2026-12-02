"""
Candidate Matching Engine for JobAreSure Recruiter System
Provides AI-assisted candidate evaluation comparing applicant profile/resume to job requirements.
Important Rule: This is an assistive evaluation tool. It never automatically hires or rejects candidates.
"""

import os
import json
import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)


def match_candidate_to_job(job_data: Dict[str, Any], applicant_data: Dict[str, Any], resume_data: Dict[str, Any] = None) -> Dict[str, Any]:
    """
    Evaluates candidate compatibility against a job posting.
    Uses LLM if OPENAI_API_KEY / AI provider is configured, otherwise fallback heuristic match engine.
    """
    job_title = job_data.get("title", "")
    job_skills = set([s.lower().strip() for s in (job_data.get("skills_required") or []) if isinstance(s, str)])
    job_desc = job_data.get("description", "")
    job_exp = job_data.get("experience_years", 0) or 0
    job_location = job_data.get("location", "")

    cand_skills = set([s.lower().strip() for s in (applicant_data.get("skills") or []) if isinstance(s, str)])
    if resume_data and isinstance(resume_data.get("skills"), list):
        for sk in resume_data["skills"]:
            if isinstance(sk, str):
                cand_skills.add(sk.lower().strip())

    cand_exp = applicant_data.get("experience_years", 0) or 0
    
    # Try AI match if API key available
    api_key = os.getenv("OPENAI_API_KEY")
    if api_key:
        try:
            import openai
            openai.api_key = api_key
            prompt = f"""You are an expert AI HR assistant for JobAreSure.
Evaluate the following candidate for the job:

JOB TITLE: {job_title}
JOB DESCRIPTION: {job_desc}
JOB REQUIRED SKILLS: {list(job_skills)}
JOB MIN EXPERIENCE: {job_exp} years

CANDIDATE NAME: {applicant_data.get('name', 'Candidate')}
CANDIDATE SKILLS: {list(cand_skills)}
CANDIDATE EXPERIENCE: {cand_exp} years
CANDIDATE EDUCATION: {applicant_data.get('education', 'N/A')}

Respond ONLY with JSON with these exact keys:
{{
  "match_score": 85,
  "matched_skills": ["Skill1", "Skill2"],
  "missing_skills": ["Skill3"],
  "relevant_experience": "Detailed summary of candidate relevant experience",
  "potential_gaps": "Any missing requirements or gaps",
  "explanation": "Clear objective rationale for the match score"
}}"""
            response = openai.ChatCompletion.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a professional HR AI candidate evaluator. Return valid JSON only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3
            )
            raw = response.choices[0].message.content.strip()
            if raw.startswith("```json"):
                raw = raw[7:]
            if raw.endswith("```"):
                raw = raw[:-3]
            parsed = json.loads(raw.strip())
            return {
                "match_score": int(parsed.get("match_score", 70)),
                "matched_skills": parsed.get("matched_skills", []),
                "missing_skills": parsed.get("missing_skills", []),
                "relevant_experience": str(parsed.get("relevant_experience", "")),
                "potential_gaps": str(parsed.get("potential_gaps", "")),
                "explanation": str(parsed.get("explanation", ""))
            }
        except Exception as e:
            logger.warning(f"AI Candidate Matching failed, falling back to heuristic: {e}")

    # Fallback heuristic calculation
    matched = list(job_skills.intersection(cand_skills))
    missing = list(job_skills - cand_skills)
    
    skill_pct = (len(matched) / max(1, len(job_skills))) * 60 if job_skills else 50
    exp_pct = min(1.0, (cand_exp / max(1, job_exp))) * 30 if job_exp > 0 else 30
    base_pct = 10
    total_score = min(100, int(skill_pct + exp_pct + base_pct))

    exp_summary = f"{cand_exp} years total reported experience (Job requires {job_exp} years)."
    gaps = []
    if missing:
        gaps.append(f"Missing required skills: {', '.join(missing[:5])}")
    if cand_exp < job_exp:
        gaps.append(f"Experience is {job_exp - cand_exp} years below requested target.")

    return {
        "match_score": total_score,
        "matched_skills": [s.title() for s in matched],
        "missing_skills": [s.title() for s in missing],
        "relevant_experience": exp_summary,
        "potential_gaps": "; ".join(gaps) if gaps else "No major skill/experience gaps identified.",
        "explanation": f"Candidate matches {len(matched)} of {len(job_skills)} requested skills with {cand_exp} years experience."
    }
