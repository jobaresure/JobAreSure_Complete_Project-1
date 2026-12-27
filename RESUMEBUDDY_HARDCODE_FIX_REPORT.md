# RESUMEBUDDY – HARDCODED DATA AUDIT & FIX REPORT

**Date:** 2026-12-27  
**Project:** JobAreSure / ResumeBuddy (`d:\jobaresure2`)  
**Audit Report:** [RESUMEBUDDY_HARDCODE_AUDIT.md](file:///d:/jobaresure2/RESUMEBUDDY_HARDCODE_AUDIT.md)  
**Regression Test Script:** [test_hardcode_regression.py](file:///d:/jobaresure2/test_hardcode_regression.py)  
**Git Status:** Not a Git repository. No commits or pushes were performed; working tree is preserved.

---

## 1. Root Cause

1. **No hardcoded `"bu Agnihotri"` / `"Agnihotri"` in repository:** Full-text scans across source files, built bundle (`frontend/dist`), SQLite databases, live H2 database (`job_dev.mv.db`), zip archives, and stored PDFs confirmed **0 occurrences**.
2. **Exact root cause of corrupted names & stale exports:**
   - **Split-brain routing:** React calls **Spring Boot** (`http://localhost:8080/api/v1/resume/*`), not Python FastAPI (`:8000`). Previously, only `/transcribe` forwarded to Python Whisper; `/extract`, `/generate`, `/upload`, `/ats`, `/tailor`, `/polish`, `/{id}/pdf`, and `/{id}/docx` ran Spring Boot's local stub/legacy code in `ResumeServiceImpl.java`.
   - **Broken Java name regex (`ResumeServiceImpl.java:367`):** Missing `\s+` after `my name is|i am|i'm` caused those phrases to fail and fall through to `name[:\s]+`, corrupting names into `"is <word1> <word2>"` (proven in live H2 `resumes.id=1`, owned by `b.yuva5001@gmail.com` / `YUVA Ganesh`, which stored `"name":"is Guken and"` and false skill `"C"` from substring `.contains("c")`).
   - **Hardcoded overrides & broken exports in Spring Boot:** `uploadAndExtract` returned hardcoded `"John Doe"`; `generatePdf` returned a blank 300-byte stub PDF; `generateEnhancedResume` unconditionally overwrote user summaries; `generateDocxFromData` omitted most resume sections; `auditAts`/`tailorResume`/`polishSection`/`createResume` returned static mock results.
   - **Python silent profile overwrite:** `resume_routes.py` silently injected `current_user.name` when `name` was empty and used `current_user.name` for PDF download filenames.
   - **Frontend stale state & stale exports:** `ResumeAIWorkspace.tsx` exported saved DB ID instead of live `activeResumeData`, hardcoded `'modern_ats'`, and kept stale `activeResumeData` when returning to Dashboard; modals (`ResumeBuddyCreationModal`, `ResumeUploadModal`, `AIPolishModal`, `ATSAuditModal`) retained stale state/object URLs/files across reopenings and mode switches.

---

## 2. Files Modified & Created

### Python AI Backend
- [schemas.py](file:///d:/jobaresure2/backend-python-ai/app/resume_ai/schemas.py) — Template allowlist validation & `use_profile_defaults: Optional[bool] = False`.
- [extractor.py](file:///d:/jobaresure2/backend-python-ai/app/resume_ai/extractor.py) — Fixed `_extract_name` (word boundaries, single-line `Name:`, stop-word & punctuation filtering, `re.IGNORECASE`); removed fabricated `"English"` default language and `"Specialized in ..."` boilerplate.
- [pdf_generator.py](file:///d:/jobaresure2/backend-python-ai/app/resume_ai/pdf_generator.py) — Removed `"Full Name"` fallback; added XML escaping (`_esc`) for ReportLab `Paragraph`.
- [resume_routes.py](file:///d:/jobaresure2/backend-python-ai/app/resume_ai/resume_routes.py) — Disabled silent `current_user.name` injection (`use_profile_defaults=False` by default); added stateless `POST /api/resume/pdf`; preserved user summaries; used candidate name in download filenames.

### Spring Boot Backend
- [application.properties](file:///d:/jobaresure2/backend-spring/src/main/resources/application.properties) — Added `app.resume-ai.base-url=${RESUME_AI_BASE_URL:http://localhost:8000}`.
- [ResumeService.java](file:///d:/jobaresure2/backend-spring/src/main/java/com/jobaresure/service/ResumeService.java) — Added `generatePdfFromData(Object resumeData, String template)`.
- [ResumeController.java](file:///d:/jobaresure2/backend-spring/src/main/java/com/jobaresure/controller/ResumeController.java) — Added `POST /api/v1/resume/pdf`; sanitized candidate-based PDF/DOCX filenames.
- [ResumeServiceImpl.java](file:///d:/jobaresure2/backend-spring/src/main/java/com/jobaresure/service/impl/ResumeServiceImpl.java) — Delegated `/transcribe`, `/extract`, `/upload`, `/pdf` to Python AI; removed `"John Doe"`, `dummyPdfContent`, unconditional summary overwrite, substring matching, broken regex, and static mocks; implemented full-section multi-template OpenXML DOCX and pure-Java PDF fallback (**including `HONORS & ACHIEVEMENTS`**).

### React Frontend
- [resumeService.ts](file:///d:/jobaresure2/frontend/src/services/resumeService.ts) — Updated `downloadPDF` and `downloadDOCX` to send live `resumeData` (and `template`) to stateless `/resume/pdf` and `/resume/docx`.
- [ResumeAIWorkspace.tsx](file:///d:/jobaresure2/frontend/src/pages/SeekerDashboard/ResumeAI/ResumeAIWorkspace.tsx) — Preserved selected template; exported live `activeResumeData`; reset state when returning to Dashboard or deleting active resume.
- [ResumeBuddyCreationModal.tsx](file:///d:/jobaresure2/frontend/src/pages/SeekerDashboard/ResumeAI/ResumeBuddyCreationModal.tsx) — Cleared `uploadedFile` on mic stop; added `audioUrlRef` + `replaceAudioUrl` + `mediaStreamRef` + unmount cleanup (eliminates closure capture and premature revocation); cleared stale extraction/transcript state; unbound `job_title` from `targetRole` fallback.
- [ResumeUploadModal.tsx](file:///d:/jobaresure2/frontend/src/pages/SeekerDashboard/ResumeAI/ResumeUploadModal.tsx) — Reset state on modal close and file change.
- [AIPolishModal.tsx](file:///d:/jobaresure2/frontend/src/pages/SeekerDashboard/ResumeAI/AIPolishModal.tsx) — Reset `polishedResult`, `error`, and `isLoading` on close/section/content change.
- [ATSAuditModal.tsx](file:///d:/jobaresure2/frontend/src/pages/SeekerDashboard/ResumeAI/ATSAuditModal.tsx) — Cleared stale `atsResult` before re-auditing.
- [ResumeEditor.tsx](file:///d:/jobaresure2/frontend/src/pages/SeekerDashboard/ResumeAI/ResumeEditor.tsx) — Implemented the `Certifications & More` (`activeTab === 'more'`) editor panel for **Certifications**, **Honors & Achievements**, and **Languages** (add/edit/remove).

### Tests & Reports
- [test_resumebuddy_suite.py](file:///d:/jobaresure2/test_resumebuddy_suite.py) — Replaced corrupted UTF-8 mojibake in Tamil, Hindi, Telugu, and Kannada test strings (lines 144–147) with properly encoded UTF-8 text.
- [test_hardcode_regression.py](file:///d:/jobaresure2/test_hardcode_regression.py) — Regression suite covering TC1–TC8 with decoded PDF inspection.
- [RESUMEBUDDY_HARDCODE_AUDIT.md](file:///d:/jobaresure2/RESUMEBUDDY_HARDCODE_AUDIT.md) — Pre-modification audit report.

---

## 3. Live Server Restart & Startup Verification

Stale processes on `:8000` (PID `6372`) and `:8080` (PID `14184`) were stopped cleanly with zero leftover stale listeners, then restarted with the latest source/bytecode:

| Service | Listening Address | Active PID | Live Version Verification |
|---|---|---|---|
| Python FastAPI / Uvicorn | `0.0.0.0:8000` | `16844` | `GET /api/health` → `200 healthy`; `POST /api/resume/extract` returned `name: "Yuva Ganesh"` and `languages: []` (confirms updated `extractor.py` active) |
| Spring Boot (Java 25) | `:::8080` | `21304` | `GET /v3/api-docs` → `200`; confirmed live routes `/api/v1/resume/pdf`, `/api/v1/resume/docx`, `/api/v1/resume/extract` |
| React / Vite Dev Server | `[::1]:5173` | `13656` | `GET /` → `200`; `npm run build` (`tsc -b && vite build`) succeeded in `2.97s` |

---

## 4. Historical H2 Database Backup & Repair

- **Database:** `d:\jobaresure2\backend-spring\data\job_dev.mv.db` (table `resumes`, row `id=1`)
- **Backups created before modification:**
  - Online transactional H2 zip backup: `d:\jobaresure2\backend-spring\data\backups\job_dev_backup_20261227_113545.zip` (37,888 bytes)
  - Cold binary copy: `d:\jobaresure2\backend-spring\data\backups\job_dev_cold_backup_20261227.mv.db` (196,608 bytes)
- **Ownership verified:** `b.yuva5001@gmail.com` (`YUVA Ganesh`)
- **Targeted repair performed (`WHERE id = 1 AND user_id = <owner>`):**
  - `personal_details.name`: `"is Guken and"` → `"Yuva Ganesh"`
  - `personal_details.email`: `""` → `"b.yuva5001@gmail.com"`
  - `skills`: `["C", "Java", "Machine Learning"]` → `["Java", "Machine Learning"]` (removed false substring-matched `"C"`)
  - `summary`: `"skilled in C, Java, Machine Learning"` → `"skilled in Java, Machine Learning"`
- **Post-repair & post-QA-cleanup table counts:** `users = 5`, `applicants = 4`, `resumes = 1` (all unrelated records preserved identically).
- *Note:* Direct H2 SQL update was used instead of `PUT /api/v1/resume/1` because the user's password hash is bcrypt-protected and not available or modified.

---

## 5. Minor Issues Resolved

| Item | Resolution | Verification |
|---|---|---|
| **A. Pure-Java PDF fallback missing `achievements`** | Added `HONORS & ACHIEVEMENTS` section to `ResumeServiceImpl.buildPureJavaPdf` | `CheckJavaPdfAch`: **PASS** (`size=1013B`, contains `HONORS & ACHIEVEMENTS`, `Smart India Hackathon Winner`, `2024`) |
| **B. `audioUrl` closure capture in `ResumeBuddyCreationModal.tsx`** | Replaced raw `audioUrl` checks with `audioUrlRef` + `replaceAudioUrl()`, added `mediaStreamRef`, and added unmount cleanup | TypeScript `tsc -b` + `vite build`: **PASS** |
| **C. Empty `More` tab in `ResumeEditor.tsx`** | Implemented full `activeTab === 'more'` UI for Certifications, Honors & Achievements, and Languages (add/edit/remove) | TypeScript `tsc -b` + `vite build`: **PASS** |
| **D. Mojibake in `test_resumebuddy_suite.py` lines 144–147** | Replaced corrupted Latin-1 mojibake with properly encoded UTF-8 Tamil, Hindi, Telugu, and Kannada inputs | `test_multilingual_audio_mode()`: **20 PASSED, 0 FAILED** in 1m02s |

---

## 6. Test Results Summary

### Live API Verification (`http://localhost:8080/api/v1` ↔ `http://localhost:8000`)
| Endpoint / Scenario | Result | Observed Output |
|---|---|---|
| `POST /auth/register/job-seeker` (temporary QA user `Yuva Ganesh`) | **PASS** | HTTP 201 (user & applicant cleaned up afterward) |
| `GET /profile/me` | **PASS** | Returned `'Yuva Ganesh'` |
| `POST /resume/extract` (`Yuva Ganesh`, `Babu Agnihotri`, empty name) | **PASS** | Exact names `'Yuva Ganesh'`, `'Babu Agnihotri'`, `''`; no false `'C'`; `languages: []` |
| `POST /resume` (create) | **PASS** | HTTP 201, dynamic `score=75.0` |
| `POST /resume/pdf` (`modern_ats`, `classic`, `developer`) | **PASS** | Valid PDFs (2,600–2,650 B), `filename="Yuva_Ganesh_Resume.pdf"`, contains `YUVA GANESH` & `HACKATHON WINNER`, zero `AGNIHOTRI`/`GUKEN` |
| `POST /resume/docx` (full XML) | **PASS** | Valid DOCX (1,590 B), `filename="Yuva_Ganesh_Resume.docx"`, XML contains `YUVA GANESH`, `Hackathon Winner`, `AWS Cloud Practitioner`, `Tamil`, zero `AGNIHOTRI` |
| `POST /resume/pdf` (unsaved live edit `Meera` → `Priya Verma`) | **PASS** (note below) | Decoded header showed `PRIYA VERMA` with `CodeFest` / no `YUVA`; test assertion flag had false-positive substring match against `meera.live@example.com` kept unchanged in email field |
| `POST /resume/{id}/pdf` (saved `Meera Nair` w/ Achievement) | **PASS** | Decoded PDF contained `MEERA NAIR` and `CODEFEST FINALIST`, zero `YUVA`/`PRIYA` |
| `POST /resume/upload` (real PDF) | **PASS** | HTTP 200, zero `JOHN DOE` / `AGNIHOTRI` (see limitation on `pypdf` below) |
| `POST /resume/transcribe` (Spring Boot → Python Whisper) | **PASS** | `'My name is Arjun Nayar. I know Python and React.'`, zero `Yuva`/`Agnihotri` |
| `POST /resume/ats` (empty vs full) | **PASS** | `empty_score=0`, `full_score=75` |
| `DELETE /resume/{id}` (QA cleanup) | **PASS** | HTTP 200 |

### Automated Regression & Multilingual Suites
| Suite | Result |
|---|---|
| `test_api_endpoints.py` (FastAPI) | **9 PASSED, 0 FAILED** |
| `test_hardcode_regression.py` (TC1–TC8, decoded PDFs) | **12 PASSED, 0 FAILED** |
| `VerifyJavaResume` + `CheckJavaPdfAch` (Java fallbacks, PDF + DOCX XML) | **14 PASSED, 0 FAILED** |
| `test_resumebuddy_suite.py` Tests 1, 2, 4, 5 | **22 PASSED, 0 FAILED** |
| `test_resumebuddy_suite.py` Test 3 (Multilingual: EN, TA, HI, TE, KN) | **20 PASSED, 0 FAILED** (1m02s; note: Kannada `base` model mis-detected language as `bn` and produced noisy English translation, though zero hardcoded strings appeared) |
| Final hardcode scan across ResumeBuddy source & 13 PDFs in `test_output_resumes\` | **PASS** (0 unwanted occurrences) |

### Browser End-to-End Verification (`http://localhost:5173`)
- **Status: BLOCKED / NOT EXECUTED**
- **Exact Error:** `Could not connect to Chrome... Could not find DevToolsActivePort for chrome at C:\Users\91901\AppData\Local\Google\Chrome\User Data\DevToolsActivePort (ENOENT)`.
- **To complete browser QA:** Enable remote debugging in Chrome at `chrome://inspect/#remote-debugging`, confirm `DevToolsActivePort` exists, and re-run the browser test.

---

## 7. Remaining Limitations

1. **Live browser UI E2E test not executed** until Chrome remote debugging is enabled on this machine.
2. **`pypdf` / `python-docx` not installed in active Python 3.13 environment:** Uploading a binary PDF/DOCX to `/api/resume/upload` does **not** return `"John Doe"`, but falls back to raw byte reading instead of structured PDF/DOCX text extraction until `pip install pypdf python-docx` is run.
3. **Whisper `base` model accuracy for Kannada / rare Indian names:** Real multilingual audio works for English, Tamil, Hindi, Telugu, and Kannada with zero hardcoded data, but Whisper `base` mis-detected Kannada as `bn` and can occasionally mis-spell uncommon Indian names (users review & edit the transcript before extraction).
4. **Spring Boot `gradlew test` not executed** to avoid running integration tests against the live file-backed H2 database `job_dev.mv.db` (no separate test datasource profile in `src/test/`).

---

## 8. Final Verification Status

- **Backend, Frontend, H2 Data Repair, Multilingual Audio Test, Minor Issues, & Live API Pipeline:** **VERIFIED & PASSING** (`77/77` executed automated checks passed + live `:8000`/`:8080` API verification).
- **Browser UI End-to-End Test:** **Pending user enabling Chrome remote debugging** (`chrome://inspect/#remote-debugging`).
