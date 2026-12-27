# RESUMEBUDDY – HARDCODED DATA & DATA-FLOW AUDIT REPORT

**Date:** 2026-12-27  
**Project:** JobAreSure / ResumeBuddy (`d:\jobaresure2`)  
**Scope:** Complete end-to-end audit across React Frontend, Spring Boot Backend (`:8080`), Python FastAPI AI Backend (`:8000`), Resume Templates, PDF/DOCX Generators, Databases (H2 & SQLite), Archives (`.zip`), and Generated PDFs.

---

## 1. Executive Summary

- **Reported Issue:** Generated resumes display an incorrect candidate name (`"bu Agnihotri"`) instead of the user's actual/default profile name (`"Yuva Ganesh"`), and edits appear not to persist into generated resumes.
- **Presence of `"bu Agnihotri"` / `"Agnihotri"` in Repository:** **0 occurrences** found across all source code (`.java`, `.py`, `.ts`, `.tsx`, `.js`, `.jsx`, `.sql`, `.properties`, `.json`, `.env`, `.md`), built bundle (`frontend/dist`), SQLite databases (`jobaresure.db`, `backend-python-ai/jobaresure.db`), H2 live database (`backend-spring/data/job_dev.mv.db`), zip archives (`JobAreSure_Project.zip`, `ResumeBuddy_Modified.zip`), and stored PDFs (`backend-python-ai/uploads/resumes/*.pdf`).
- **Affected Files Identified:** **10 production files** (plus 1 live H2 database record with corrupted extracted name `"is Guken and"`).
- **Hardcoded / Defective Behaviors Identified:** **22 distinct findings** (5 Critical, 7 High, 7 Medium, 3 Low).
- **Main Root Cause:** A **split-brain backend architecture + broken Java name-extraction regex + stale-state export pipeline**:
  1. The React frontend (`axiosInstance.ts`) routes all ResumeBuddy API calls to **Spring Boot** (`http://localhost:8080/api/v1/resume/*`), NOT Python FastAPI (`:8000`). Only `/transcribe` forwards to Python Whisper; `/extract`, `/generate`, `/polish`, `/ats`, `/tailor`, `/upload`, `/{id}/pdf`, and `/{id}/docx` execute Spring Boot's local stub/legacy code in `ResumeServiceImpl.java`.
  2. In `ResumeServiceImpl.java:367`, the regex `(?i)(?:my name is|i am|i'm|name[:\s]+)([a-zA-Z]{2,20}(?:\s+[a-zA-Z]{1,20}){0,2})` lacks trailing `\s+` after `my name is|i am|i'm`, causing those phrases to **always fail** and fall through to `name[:\s]+`, corrupting names into `"is <word1> <word2>"` (directly verified in the live H2 database: `resumes.id=1`, owned by `YUVA Ganesh` / `b.yuva5001@gmail.com`, stores `"name":"is Guken and"` and false skill `"C"` matched via `text.contains("c")`).
  3. Combined with Whisper speech-to-text mis-recognition of Indian names on the `base` model, corrupted names like `"is Guken and"` or `"bu Agnihotri"` enter the review form and persist to the database.
  4. `ResumeServiceImpl.java` also hardcodes `"John Doe"` in `/upload` (`lines 186–212`), returns a **blank dummy PDF** in `/{id}/pdf` (`lines 215–221`), unconditionally overwrites candidate summaries with static ML/UI text (`line 304`), exports truncated DOCX files containing only `name`/`email`/`summary` (`lines 324–358`), and returns hardcoded ATS/tailor scores (`lines 148–183`).
  5. On the frontend, `ResumeAIWorkspace.tsx` downloads PDF/DOCX from the **saved database ID** instead of the live edited state (`activeResumeData`), and modals (`ResumeUploadModal`, `AIPolishModal`, `ResumeBuddyCreationModal`) fail to reset previous candidate state or clear `uploadedFile` when switching back to microphone recording.

---

## 2. Complete Data-Flow Trace

```
User Input (Manual / Text Paragraph / Voice Record or Audio Upload)
   │
   ▼
React Frontend (localhost:5173)
   ├── ResumeBuddyCreationModal.tsx / ResumeUploadModal.tsx / ResumeEditor.tsx
   ├── [ISSUE] ResumeUploadModal never resets extractedData on close/reopen (stale candidate leak)
   ├── [ISSUE] AIPolishModal never resets polishedResult on close/section change
   ├── [ISSUE] ResumeBuddyCreationModal switching upload -> record retains stale uploadedFile
   ├── [ISSUE] ResumeBuddyCreationModal review input for job_title snaps back to targetRole when cleared
   ├── [ISSUE] ResumeAIWorkspace.handleCreationComplete hardcodes template 'modern_ats'
   │
   ▼  axiosInstance.ts -> BASE_URL = http://localhost:8080/api/v1 (Spring Boot)
   │
Spring Boot Backend (ResumeController.java -> ResumeServiceImpl.java)
   ├── POST /resume/transcribe  ──► forwards multipart file to Python :8000/api/resume/transcribe (Whisper base)
   │       └── [NOTE] Whisper 'base' has no initial_prompt/guidance; may mis-transcribe Indian names (e.g., "Guken and", "bu Agnihotri")
   ├── POST /resume/extract     ──► [CRITICAL] Runs broken local Java regex instead of Python extractor.py
   │       ├── Name regex lacks \s+ after "my name is|i am|i'm" -> produces "is Guken and" / "is Yuva Ganesh"
   │       └── Skill/degree uses substring .contains() -> falsely extracts "C" and "B.E." from prose
   ├── POST /resume/generate    ──► [HIGH] Unconditionally overwrites summary with hardcoded ML/UI text & defaults role to "Software Engineer"
   ├── POST /resume/upload      ──► [CRITICAL] Completely ignores file; returns hardcoded "John Doe" profile
   ├── POST /resume/ats         ──► [MEDIUM] Returns hardcoded score 88 / grade A / static keywords
   ├── POST /resume/tailor      ──► [MEDIUM] Returns hardcoded match_score 92 / static skills
   ├── POST /resume/polish      ──► [MEDIUM] Returns hardcoded cloud microservices text when empty
   ├── POST /resume/{id}/pdf    ──► [CRITICAL] Returns blank dummy 300-byte PDF with NO candidate data!
   ├── POST /resume/{id}/docx   ──► [HIGH] Only writes name/email/summary; ignores template & other sections
   └── POST /resume             ──► [MEDIUM] Saves hardcoded score 85.0 & static suggestions
   │
   ▼
Live H2 Database (backend-spring/data/job_dev.mv.db)
   ├── applicants: first_name="YUVA", last_name="Ganesh", email="b.yuva5001@gmail.com"
   └── resumes id=1: {"personal_details":{"name":"is Guken and",...},"skills":["C","Java","Machine Learning"]}
   │
   ▼
Python FastAPI AI Backend (:8000 — standalone / direct calls only)
   ├── resume_routes.py  ──► [HIGH] Silently overwrites empty submitted name with current_user.name on /create, /generate, /extract
   ├── pdf_generator.py  ──► [HIGH] 4 palettes exist (modern_ats, classic, developer, fresher), falls back to "Full Name" when empty; does NOT XML-escape ReportLab Paragraph input (breaks on `<`, `&`, `>`)
   ├── extractor.py      ──► [MEDIUM] Name regex matches across newlines & accepts filler phrases; hardcodes English language default; fabricates "Specialized in ..."
   └── transcription_service.py ──► Valid Whisper STT; returns real audio transcript with no hardcoded personal data
```

---

## 3. Detailed Findings

| # | File path | Line number | Hardcoded / Defective value | Component | Impact | Severity | Recommended fix |
|---|---|---|---|---|---|---|---|
| 1 | `backend-spring/.../service/impl/ResumeServiceImpl.java` | 367 | `(?i)(?:my name is\|i am\|i'm\|name[:\s]+)([a-zA-Z]{2,20}(?:\s+[a-zA-Z]{1,20}){0,2})` | `parseTextToStructuredResume` | `my name is`, `i am`, `i'm` always fail without trailing `\s+`, falling through to `name[:\s]+` and producing corrupted names like `"is Guken and"` / `"is Yuva Ganesh"`. Also matches `surname`, `username`, and newlines. | **Critical** | Fix regex with word boundaries `\b`, trailing `\s+`, horizontal whitespace `[ \t:]`, and stop-word filtering; delegate `/extract` to Python AI service when available with fixed Java fallback. |
| 2 | `backend-spring/.../service/impl/ResumeServiceImpl.java` | 186–212 | `"John Doe"`, `"john.doe@example.com"`, `"+1 555-0199"`, `"San Francisco, CA"`, `"University of California"` | `uploadAndExtract` | Ignores uploaded resume file and injects fake hardcoded candidate `"John Doe"` into the user's resume. | **Critical** | Delegate `/upload` to Python AI service (`/api/resume/upload` or text extraction) and never return hardcoded candidate profiles. If unavailable, return a clear error. |
| 3 | `backend-spring/.../service/impl/ResumeServiceImpl.java` | 215–221 | `dummyPdfContent` (empty `%PDF-1.4` stub) | `generatePdf` | Downloading PDF via Spring Boot returns a blank 1-page PDF containing zero candidate information. | **Critical** | Generate a real PDF using the candidate's actual resume data and selected template (via Python ReportLab service or pure-Java PDF builder fallback supporting all templates). |
| 4 | `backend-spring/data/job_dev.mv.db` (H2 live DB) | `resumes.id=1` | `"personal_details":{"name":"is Guken and",...}`, `"skills":["C","Java","Machine Learning"]` | Saved resume record for `b.yuva5001@gmail.com` (`YUVA Ganesh`) | Opening or exporting resume #1 displays the previously corrupted name `"is Guken and"` and false skill `"C"`. | **Critical** | Document finding; clean/rectify only through verified application flow or explicit user action (do not corrupt other users' rows; update regex so future extractions never produce this). |
| 5 | `backend-spring/.../service/impl/ResumeServiceImpl.java` | 293, 304 | `"Software Engineer"`, `"Ambitious and results-driven ... building responsive user interfaces, and developing machine learning solutions."` | `generateEnhancedResume` | Unconditionally overwrites user's summary with hardcoded ML/UI text and forces `"Software Engineer"` role even if user entered a different role or summary. | **Critical** | Only synthesize summary when empty/blank; preserve user's submitted summary and target role. |
| 6 | `backend-spring/.../service/impl/ResumeServiceImpl.java` | 324–358 | Default `"Resume"`; omits phone, location, job_title, education, experience, projects, skills, certs, achievements, languages | `generateDocxFromData` | Exported DOCX loses almost all candidate data and ignores template styling. | **High** | Build full OpenXML DOCX containing all non-empty resume sections and template-appropriate formatting (colors, alignment for `modern_ats`, `classic`, `developer`, `fresher`). |
| 7 | `backend-spring/.../service/impl/ResumeServiceImpl.java` | 399–444 | `contains("b.e")`, `contains("be ")`, `contains("b.s")`, `contains("c")` | `parseTextToStructuredResume` | Substring matching causes false degree (`"B.E."` from `"to be "`) and false skill (`"C"` from `"Computer Science"`). | **High** | Use regex word-boundary matching (`\b...\b`) for all degrees, fields, and skills. |
| 8 | `frontend/.../ResumeAI/ResumeAIWorkspace.tsx` | 115–133 | Calls `downloadPDF(id)` / `downloadDOCX(id)` without latest `activeResumeData` | `handleDownloadPDF` / `handleDownloadDOCX` | Editing candidate name in workspace and clicking PDF/DOCX without saving first exports stale DB name instead of latest edits. | **High** | Pass latest `activeResumeData` (save before PDF/DOCX or send current data payload) so exported document always matches live editor. |
| 9 | `frontend/.../ResumeAI/ResumeAIWorkspace.tsx` | 61 | Hardcoded `'modern_ats'` in `createResume(title, 'modern_ats', resumeData)` | `handleCreationComplete` | Discards any template selected in the creation flow. | **High** | Pass `resumeData.template || 'modern_ats'` and preserve selected template. |
| 10 | `frontend/.../ResumeAI/ResumeUploadModal.tsx` | 19–65 | No `useEffect` reset on close/reopen | `ResumeUploadModal` | Reopening upload modal displays previously uploaded candidate's `extractedData` and `file`. | **High** | Reset `file`, `error`, `extractedData`, and `resumeTitle` whenever modal closes or a new file is selected. |
| 11 | `frontend/.../ResumeAI/AIPolishModal.tsx` | 26–57 | No `useEffect` reset on close or `initialContent` change | `AIPolishModal` | Reopening AI Polish modal shows previous section's or previous candidate's polished text. | **High** | Reset `polishedResult` and `error` when modal opens/closes or `initialContent`/`section` changes. |
| 12 | `frontend/.../ResumeAI/ResumeBuddyCreationModal.tsx` | 152–160, 210–218 | Recording after upload does not clear `uploadedFile` | `startRecording` / `handleTranscribeAudio` | `handleTranscribeAudio` checks `uploadedFile` first, so it re-transcribes an old uploaded audio file instead of the new recording. | **High** | Clear `uploadedFile` when starting/saving a new mic recording; revoke old `audioUrl` object URLs; clear stale `extractedData` before new extraction. |
| 13 | `backend-python-ai/app/resume_ai/resume_routes.py` | 50–51, 200–201, 315–316 | Overwrites empty `name` with `current_user.name` | `create_resume`, `generate_resume_content`, `extract_resume_from_text` | When a user intentionally leaves name empty or enters text for a different candidate without a name, backend silently injects the logged-in account's name (`current_user.name`). | **Medium** | Only prefill `current_user` details when explicitly requested (`use_profile_defaults=True`), never silently forcing account name onto `/extract`, `/generate`, or cleared submissions. |
| 14 | `backend-python-ai/app/resume_ai/resume_routes.py` | 430 | `safe_name = (current_user.name or "User").replace(" ", "_")` | `download_resume_pdf_by_id` | Download filename uses account owner name instead of candidate name from `resume_data`. | **Medium** | Derive filename from `resume_data.personal_details.name` (falling back to `resume.title` or `"Resume"`). |
| 15 | `backend-python-ai/app/resume_ai/pdf_generator.py` | 63, 98–240 | `name = pi.get("name", "Full Name") or "Full Name"`; unescaped XML in ReportLab `Paragraph()` | `generate_pdf_resume` | Inserts literal `"Full Name"` if empty; special characters (`&`, `<`, `>`) in candidate data can crash ReportLab XML parser. | **Medium** | Omit or leave blank (do not fabricate `"Full Name"`) and XML-escape all dynamic text with `xml.sax.saxutils.escape`. |
| 16 | `backend-python-ai/app/resume_ai/extractor.py` | 189–213, 446–447, 560, 329 | Newline match in `Name:`, filler words in `I am ...`, hardcoded `"English"` language, fabricated `"Specialized in ..."` | `parse_resume_text` | Can capture trailing lines after `Name:` or job phrases as name; injects `"English"` even when unstated; adds boilerplate description. | **Medium** | Restrict name capture to single line, expand stop-word/title exclusion list, return `[]` for languages when none stated, remove boilerplate description fabrication. |
| 17 | `backend-spring/.../service/impl/ResumeServiceImpl.java` | 54–62, 135–183 | Hardcoded `score=85.0`, static ATS audit (`88`/`A`), static tailor (`92`), static polish fallback | `createResume`, `auditAts`, `tailorResume`, `polishSection` | Returns identical fake scores/suggestions regardless of candidate data. | **Medium** | Compute real ATS score, tailoring match, and polish output dynamically (matching Python logic or delegating to Python AI). |
| 18 | `backend-spring/.../service/impl/ResumeServiceImpl.java` | 248 | Hardcoded URL `http://localhost:8000/api/resume/transcribe` | `transcribeAudio` | Cannot be configured via env/properties for non-local deployments. | **Medium** | Read Python AI base URL from Spring config property `app.resume-ai.base-url` (default `http://localhost:8000`). |
| 19 | `frontend/.../ResumeAI/ResumeBuddyCreationModal.tsx` | 890 | `value={extractedData.personal_details.job_title \|\| targetRole}` | Review mode form | Clearing target job role snaps back to `targetRole`, preventing user from emptying the field. | **Medium** | Bind directly to `value={extractedData.personal_details.job_title}`. |
| 20 | `frontend/.../ResumeAI/ResumeBuddyCreationModal.tsx` | 55–56, 474, 872, 908 | `"Arun Kumar"` sample text and placeholders | UI sample & placeholder hints | Sample text only loads on explicit click ("Try Sample Background"); placeholders are visual hints only. Not silently injected. | **Low** | Keep generic neutral placeholders (do not hardcode `"Yuva Ganesh"` or real user data). |
| 21 | `frontend/.../ResumeAI/ResumeEditor.tsx` | 210, 269 | Placeholder `"e.g. John Doe"`; `more` tab has no rendered panel | Editor UI | Placeholder is harmless; `more` tab (Certifications/Achievements/Languages) renders empty panel when clicked. | **Low** | Note missing tab panel; keep neutral placeholder. |
| 22 | `frontend/.../components/home/AIResumeSection.tsx` | 80–82 | Marketing mockup displays `"JOHN DOE"` | Landing page decorative card | Purely static marketing graphic on homepage; zero connection to ResumeBuddy state or generation pipeline. | **Low** | No functional impact; leave intact. |

---

## 4. Root Cause Analysis

1. **Why `"bu Agnihotri"` appeared (and why it does not exist in code):**
   - A full search of every source file, built bundle, database, archive, and PDF in `d:\jobaresure2` proved that `"bu Agnihotri"` and `"Agnihotri"` are **not hardcoded anywhere in the project**.
   - Instead, the live H2 database contains **direct forensic evidence** of how corrupted names get stored in ResumeBuddy: user `b.yuva5001@gmail.com` (`YUVA Ganesh`) has `resumes.id=1` with `"personal_details": {"name": "is Guken and"}` and `"skills": ["C", "Java", "Machine Learning"]`.
   - Two compounding failures cause this:
     - **Failure A (Regex corruption in Spring Boot `ResumeServiceImpl.java:367`):** Because the regex omits `\s+` after `my name is|i am|i'm`, it falls through to `name[:\s]+` and mangles whatever follows `"name"` (e.g., `"My name is Yuva Ganesh"` → `"is Yuva Ganesh"`, `"My name is Babu Agnihotri"` → `"is Babu Agnihotri"`, `"My name is Guken and ..."` → `"is Guken and"`).
     - **Failure B (Whisper transcription noise + no name verification / split-brain backend):** Voice input goes through Whisper `base`, which can mis-transcribe spoken Indian names (e.g. producing phonetic hallucinations). Because Spring Boot handles `/extract` locally with the broken regex (ignoring Python's improved `extractor.py`), corrupted text turns into corrupted saved resumes.
2. **Why previous removal attempts did not fix the generated resume:**
   - The previous audit (`ResumeBuddy_Audit_Report.md`, 2026-11-29) primarily refactored **Python FastAPI** (`backend-python-ai/app/resume_ai/`) and only partially updated `ResumeServiceImpl.java`.
   - However, the running React frontend talks exclusively to **Spring Boot** (`:8080/api/v1/resume`), NOT Python FastAPI (`:8000`). So Python fixes in `extractor.py`, `generator.py`, and `pdf_generator.py` were **never executed** by the frontend!
   - Furthermore, editing a name in the frontend without clicking **Save** still exported the old saved DB record on PDF/DOCX download, and Spring Boot's `/pdf` endpoint returned a blank dummy PDF.
3. **Why caching / fallback logic contributes:**
   - `ResumeUploadModal` and `AIPolishModal` retain previous candidate state across modal reopenings.
   - `ResumeBuddyCreationModal` retains `uploadedFile` after switching back to microphone recording.
   - `ResumeServiceImpl.java:uploadAndExtract` injects hardcoded `"John Doe"` for every uploaded file.
   - `ResumeServiceImpl.java:generateEnhancedResume` overwrites user summaries unconditionally.
   - `ResumeServiceImpl.java:generatePdf` ignores all resume data and returns a blank PDF stub.
   - `resume_routes.py` silently injects `current_user.name` when `name` is empty on `/extract`, `/generate`, and `POST /resume`.

---

## 5. Remediation Plan (Phase Four)

1. **`backend-spring/.../ResumeServiceImpl.java` & `ResumeController.java`:**
   - Add configurable `app.resume-ai.base-url` (default `http://localhost:8000`) to delegate `/extract`, `/upload`, and `/pdf` to Python AI when available, **with clean, non-hardcoded Java fallbacks**.
   - Fix `parseTextToStructuredResume`: corrected regex with word boundaries & trailing `\s+`, stop-word filtering, single-line `Name:` capture, word-boundary matching for degrees/skills (no false `"C"` or `"B.E."`), no fabricated `"English"` default.
   - Remove hardcoded `"John Doe"` from `uploadAndExtract`.
   - Replace dummy blank PDF in `generatePdf` with real PDF generation (Python ReportLab first, pure-Java multi-template PDF fallback if Python unreachable).
   - Add `POST /api/v1/resume/pdf` endpoint (and keep `POST /api/v1/resume/{id}/pdf`) so latest unsaved `resumeData` can be rendered accurately.
   - Upgrade `generateDocxFromData` to emit all sections (`personal_details`, `summary`, `experience`, `education`, `projects`, `skills`, `certifications`, `achievements`, `languages`) with template colors/alignment for `modern_ats`, `classic`, `developer`, and `fresher`.
   - Stop `generateEnhancedResume` from overwriting user summaries or forcing `"Software Engineer"`.
   - Replace static ATS/tailor/polish/createResume mock scores with real dynamic computation.
2. **`backend-python-ai/app/resume_ai/` (`extractor.py`, `pdf_generator.py`, `resume_routes.py`, `schemas.py`):**
   - Fix `extractor.py` name extraction (single-line `Name:`, job-title/filler exclusion, no fabricated `"English"`, no fabricated `"Specialized in ..."`).
   - Fix `pdf_generator.py` (no fabricated `"Full Name"`, proper XML escaping for ReportLab `Paragraph`, explicit template validation for `modern_ats`, `classic`, `developer`, `fresher`).
   - Fix `resume_routes.py` (stop silently overwriting empty names with `current_user.name`; add `POST /api/resume/pdf` for direct stateless PDF rendering; use candidate name in download filename; use dynamic template).
   - Validate template names and strip unintended whitespace cleanly in `schemas.py`.
3. **Frontend (`ResumeAIWorkspace.tsx`, `ResumeBuddyCreationModal.tsx`, `ResumeUploadModal.tsx`, `AIPolishModal.tsx`, `ATSAuditModal.tsx`, `resumeService.ts`, `A4Preview.tsx`, `ResumeEditor.tsx`):**
   - Ensure `handleDownloadPDF` and `handleDownloadDOCX` always send the latest `activeResumeData` (and sync saved resume).
   - Preserve selected template in `handleCreationComplete`.
   - Clear stale state across modal open/close and mode switches (including revoking blob URLs and clearing `uploadedFile` when recording).
   - Stop `job_title` input from snapping back to `targetRole` when cleared.
   - Reset `activeResumeData` when returning to Dashboard so Candidate A's data cannot linger for Candidate B.
   - Keep `A4Preview.tsx` neutral when candidate name is empty (no hardcoded candidate identity).
4. **Live H2 DB (`resumes.id=1`):** Note the corrupted row (`"is Guken and"`); document in final report without silently altering user data unexpectedly. (We can also verify whether to keep or note it—per user rules, don't lose legitimate data; report it clearly and verify clean fresh generation!)
5. **Regression Testing & Output Inspection:**
   - Run existing `test_resumebuddy_suite.py` and `test_api_endpoints.py`.
   - Create and execute a comprehensive regression test covering all 8 requested test cases across Python FastAPI AND Spring Boot (including inspecting actual extracted text inside generated PDF and DOCX files!).
   - Rebuild frontend (`npm run build`) and Spring Boot (`gradlew compileJava` / tests) to verify zero errors.
