# RESUMEBUDDY – AUDIO TRANSCRIPTION TIMEOUT FIX REPORT

**Date:** 2026-12-27  
**Recording Investigated:** `C:\Users\91901\Downloads\WhatsApp Ptt 2026-11-06 at 10.22.18 AM.ogg` (741,471 bytes / 724.1 KB, Opus 48 kHz, **319.15s = 5 min 19 sec**)  
*(Note: matched the exact 724.1 KB / 5:19 duration reported; timestamp in Downloads is `10.22.18 AM`.)*

---

## 1. Exact Root Cause

The uploaded `.ogg` file **did** reach Spring Boot, FastAPI, and Whisper, and Whisper **succeeded** (`200 OK`) — confirmed directly in Python Uvicorn logs (`4× POST /api/resume/transcribe HTTP/1.1 200 OK`) and reproduced directly on the actual file:

- **Direct Whisper benchmark (before fix, `beam_size=5`):** **`75.82 seconds`** (`200 OK`, `lang=en`, `dur=319.15s`).
- **Frontend Axios timeout (`axiosInstance.ts:16`):** **`30 seconds`** (with no per-request override in `resumeService.ts`). Every transcription taking >30s aborted with `ECONNABORTED` in the browser.
- **Spring Boot `HttpClient` timeout (`ResumeServiceImpl.java:428`):** **`60 seconds`**. Even without the Axios timeout, Spring Boot aborted the connection 15.8s before Whisper finished, swallowing `HttpTimeoutException` and Python HTTP error bodies into a generic `"Speech transcription service is currently unavailable"` message.
- **Spring Boot multipart limit (`application.properties`):** Unconfigured (default **`1 MB`**), which would reject larger 5–10 minute WAV/M4A recordings.
- **Frontend UX / duplicate requests (`ResumeBuddyCreationModal.tsx`):** No `if (isTranscribing) return;` guard, no elapsed-time progress feedback, no empty-transcript guard before `toast.success`, and error handling only checked FastAPI's `detail` field (ignoring Spring Boot's `message`, `ECONNABORTED`, `ERR_NETWORK`, `413`, `503`, `504`).

---

## 2. Affected Files

1. [transcription_service.py](file:///d:/jobaresure2/backend-python-ai/app/resume_ai/transcription_service.py) — Adaptive Whisper decoding (`beam_size=1` for recordings `>60s`, `beam_size=5` for short recordings `<=60s`, overridable via `WHISPER_BEAM_SIZE`), passing `language=detected_lang` on non-English translate pass, and timing/diagnostic logs. Temp file cleanup in `finally:` preserved.
2. [application.properties](file:///d:/jobaresure2/backend-spring/src/main/resources/application.properties) — Added configurable connect timeout, transcribe timeout, and `25MB` / `30MB` servlet multipart limits.
3. [GlobalExceptionHandler.java](file:///d:/jobaresure2/backend-spring/src/main/java/com/jobaresure/exception/GlobalExceptionHandler.java) — Added handlers for `ResponseStatusException` (preserves `400`/`502`/`503`/`504`), `IllegalArgumentException` (`400`), and `MaxUploadSizeExceededException` (`413`).
4. [ResumeServiceImpl.java](file:///d:/jobaresure2/backend-spring/src/main/java/com/jobaresure/service/impl/ResumeServiceImpl.java) — Injected configurable `connectTimeoutSeconds` (`10s`) and `transcribeTimeoutSeconds` (`300s`); added explicit 25 MB check, `HttpClient.newBuilder().connectTimeout(...)`, elapsed ms logging, distinct handling for `HttpTimeoutException` (`504`), `ConnectException` (`503`), `4xx` (`400` with Python `detail`), and `5xx` (`502`).
5. [resumeService.ts](file:///d:/jobaresure2/frontend/src/services/resumeService.ts) — Added configurable `TRANSCRIBE_TIMEOUT_MS` (`VITE_TRANSCRIBE_TIMEOUT_MS`, default `330000` ms = `5.5 min`) override exclusively on `POST /resume/transcribe` (normal API calls keep `30000` ms).
6. [ResumeBuddyCreationModal.tsx](file:///d:/jobaresure2/frontend/src/pages/SeekerDashboard/ResumeAI/ResumeBuddyCreationModal.tsx) — Added `isTranscribing` duplicate-request guard, live elapsed-time counter (`transcribingElapsed`) shown on transcribe buttons, empty-transcript check (never shows success on blank text), and distinct error messages for timeout (`ECONNABORTED`/`504`), backend unavailable (`ERR_NETWORK`/`503`), oversized file (`413`), unsupported/invalid audio (`400`), and Whisper failure (`500`/`502`).

---

## 3. Timeout & Upload Configuration (Before vs After)

| Layer / Setting | Before | After | Configurable Via |
|---|---|---|---|
| Frontend Axios (general API) | `30s` | `30s` (unchanged) | — |
| Frontend Axios (`/resume/transcribe`) | `30s` (inherited) | **`330s` (5.5 min)** | `VITE_TRANSCRIBE_TIMEOUT_MS` |
| Spring Boot connect timeout | default (unbounded) | **`10s`** | `RESUME_AI_CONNECT_TIMEOUT_SECONDS` |
| Spring Boot transcribe timeout | `60s` (hardcoded) | **`300s` (5 min)** | `RESUME_AI_TRANSCRIBE_TIMEOUT_SECONDS` |
| Spring Boot multipart max file size | `1 MB` (default) | **`25 MB`** | `MULTIPART_MAX_FILE_SIZE` |
| Spring Boot multipart max request size | `10 MB` (default) | **`30 MB`** | `MULTIPART_MAX_REQUEST_SIZE` |
| Whisper `beam_size` (`<=60s` audio) | `5` | `5` (unchanged accuracy) | `WHISPER_BEAM_SIZE` |
| Whisper `beam_size` (`>60s` audio) | `5` (`75.82s` for 5:19 OGG) | **`1` (`35.00s` for 5:19 OGG — 2.17× faster)** | `WHISPER_BEAM_SIZE` |

---

## 4. Build & Live Backend Logs

- **Spring Boot `compileJava`:** `BUILD SUCCESSFUL in 37s` (minor deprecation note on `HttpStatus.PAYLOAD_TOO_LARGE` in Spring Framework 7).
- **React `npm run build` (`tsc -b && vite build`):** `✓ built in 3.40s` (zero errors).
- **Restarted Live Services:**
  - Python FastAPI (`0.0.0.0:8000`, PID `1444`): `Application startup complete.`
  - Spring Boot (`:::8080`, PID `17632`): running updated code with `timeout: 300s`.
  - React / Vite (`[::1]:5173`, PID `13656`): serving updated frontend.
- **Actual Spring Boot Log Excerpt (5:19 OGG):**
  ```text
  Processing speech-to-text for audio file: WhatsApp Ptt 2026-11-06 at 10.22.18 AM.ogg, size: 741471 bytes, timeout: 300s
  Audio transcription completed for 'WhatsApp Ptt 2026-11-06 at 10.22.18 AM.ogg' in 34950 ms
  Extracting structured resume data from input text length: 4076, targetRole:
  ```
- **Actual Python Uvicorn Log Excerpt:**
  ```text
  POST /api/resume/transcribe HTTP/1.1" 200 OK   (short MP3)
  POST /api/resume/extract HTTP/1.1" 200 OK
  POST /api/resume/transcribe HTTP/1.1" 200 OK   (5:19 OGG)
  POST /api/resume/extract HTTP/1.1" 200 OK
  ```

---

## 5. End-to-End Live Test Results (`:8080` → `:8000` → Whisper)

| Test Case | Result | Actual Output / Timing |
|---|---|---|
| **0-byte audio** (`empty.ogg`) | **PASS** | `HTTP 400`: `"No audio file provided for transcription."` |
| **Unsupported format** (`notes.txt`) | **PASS** | `HTTP 400`: `"Unsupported audio format '.txt'. Supported formats: .aac, .flac, .m4a, .mp3, .ogg, .opus, .wav, .webm"` |
| **Short MP3** (`kavya_short.mp3`, `8.64s`) | **PASS** | `HTTP 200` in **`6.11s`**; `lang=en`; transcript: `'My name is Kavya Menon. I completed BTEC computer science. I know Python, SQL and React.'` |
| **Short MP3 → Extract** | **PASS** | `name='Kavya Menon'`, `skills=['Python', 'SQL', 'React']` |
| **Actual 5:19 OGG** (`WhatsApp Ptt 2026-11-06 at 10.22.18 AM.ogg`, `741,471 B`, `319.15s`) | **PASS** | `HTTP 200` in **`35.00s`** (Spring elapsed: `34950 ms`, down from `75.82s`); `lang=en (English)`, `prob=0.542`, `4,076` chars transcribed cleanly |
| **5:19 OGG → Extract** | **PASS** | `HTTP 200`, `location='Bangalore'` extracted from announcement transcript (see note below) |
| **Temporary QA user cleanup** | **PASS** | Deleted `audio_qa_1798353449@example.com`; DB counts preserved (`users=5`, `applicants=4`, `resumes=1`) |

---

## 6. Remaining Limitations

1. **Non-resume speech extraction:** The `5:19` test recording is a Volvo internship announcement (not a self-introduction); `extractor.py` matched `"telling you"` from `"I am telling you..."` because `"telling"` / `"you"` are not in `NON_NAME_WORDS`. This is harmless for real resume introductions and was left untouched to avoid modifying unrelated extraction logic.
2. **Non-English long recordings (5–10 min):** Non-English recordings perform two passes (`transcribe` + `translate`) with `beam_size=1`. For 10-minute non-English files on slower CPUs, total runtime can approach 2–4 minutes; if needed, increase `RESUME_AI_TRANSCRIBE_TIMEOUT_SECONDS` (e.g. `600`) and `VITE_TRANSCRIBE_TIMEOUT_MS` (e.g. `630000`).
3. **Browser UI click-through:** Not re-executed automatically because Chrome remote debugging (`chrome://inspect/#remote-debugging`) is disabled on this machine. All API layers and compiled React bundle are verified live.
4. **Minor Spring Framework 7 deprecation note:** `HttpStatus.PAYLOAD_TOO_LARGE` in `GlobalExceptionHandler.java` triggers a deprecation compiler note (still works and returns HTTP `413`).
5. **No Git commits or pushes performed.** All previously completed hardcode fixes and repaired H2 `resumes.id=1` record (`Yuva Ganesh`) remain intact.
