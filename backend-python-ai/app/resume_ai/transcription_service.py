"""
Multilingual Whisper Audio Transcription and Translation Service.
Powered by faster-whisper and PyAV for robust multilingual audio processing.
"""
import os
import tempfile
import logging
yuva-resumebuddy-update
import threading
import time

main
from typing import Dict, Any, Optional
import av

# PyAV 19.x compatibility patch: faster-whisper passes metadata_errors='ignore',
# which was removed in PyAV 19. Pop it safely if present.
_orig_av_open = av.open
def _compatible_av_open(*args, **kwargs):
    kwargs.pop("metadata_errors", None)
    return _orig_av_open(*args, **kwargs)
av.open = _compatible_av_open

logger = logging.getLogger(__name__)

# Supported Indian languages and global languages mapping
LANGUAGE_MAP = {
    "en": "English",
    "ta": "Tamil",
    "hi": "Hindi",
    "te": "Telugu",
    "kn": "Kannada",
    "ml": "Malayalam",
    "bn": "Bengali",
    "mr": "Marathi",
    "gu": "Gujarati",
    "pa": "Punjabi",
    "ur": "Urdu",
    "or": "Odia",
    "as": "Assamese",
    "es": "Spanish",
    "fr": "French",
    "de": "German",
}

SUPPORTED_EXTENSIONS = {".mp3", ".wav", ".m4a", ".webm", ".ogg", ".opus", ".aac", ".flac"}
MAX_AUDIO_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB


class WhisperService:
    _instance = None
    _model = None
 yuva-resumebuddy-update
    _instance_lock = threading.Lock()
    _model_lock = threading.Lock()
 main

    def __init__(self, model_size: Optional[str] = None):
        self.model_size = model_size or os.environ.get("WHISPER_MODEL_SIZE", "base")
        self.device = os.environ.get("WHISPER_DEVICE", "cpu")
        self.compute_type = os.environ.get("WHISPER_COMPUTE_TYPE", "int8")

    @classmethod
    def get_instance(cls) -> "WhisperService":
        if cls._instance is None:
yuva-resumebuddy-update
            with cls._instance_lock:
                if cls._instance is None:
                    cls._instance = cls()

            cls._instance = cls()
 main
        return cls._instance

    def get_model(self):
        if self._model is None:
 yuva-resumebuddy-update
            with self._model_lock:
                if self._model is None:
                    try:
                        from faster_whisper import WhisperModel
                        logger.info(
                            f"Loading faster-whisper model: size={self.model_size}, device={self.device}, compute_type={self.compute_type}"
                        )
                        self._model = WhisperModel(
                            self.model_size,
                            device=self.device,
                            compute_type=self.compute_type
                        )
                        logger.info("faster-whisper model loaded and cached in memory.")
                    except Exception as e:
                        logger.error(f"Failed to load faster-whisper model '{self.model_size}': {e}")
                        raise RuntimeError(
                            f"Speech transcription model '{self.model_size}' is unavailable or failed to initialize: {e}"
                        ) from e

            from faster_whisper import WhisperModel
            logger.info(
                f"Loading faster-whisper model: size={self.model_size}, device={self.device}, compute_type={self.compute_type}"
            )
            self._model = WhisperModel(
                self.model_size,
                device=self.device,
                compute_type=self.compute_type
            )
            logger.info("faster-whisper model loaded and cached in memory.")
 main
        return self._model

    def validate_audio_file(self, file_path: str, original_filename: str):
        """Validate file existence, size, extension, and audio integrity."""
        if not os.path.exists(file_path):
            raise ValueError("Audio file does not exist.")

        file_size = os.path.getsize(file_path)
        if file_size == 0:
            raise ValueError("Audio file is empty (0 bytes). Please record or upload a valid audio file.")

        if file_size > MAX_AUDIO_SIZE_BYTES:
            raise ValueError(f"Audio file exceeds maximum size limit of {MAX_AUDIO_SIZE_BYTES / (1024*1024):.0f}MB.")

        ext = os.path.splitext(original_filename.lower())[1]
        if ext not in SUPPORTED_EXTENSIONS:
            raise ValueError(
                f"Unsupported audio format '{ext}'. Supported formats: {', '.join(sorted(SUPPORTED_EXTENSIONS))}"
            )

        # Validate with PyAV that audio streams can be read
        try:
            with av.open(file_path) as container:
                audio_streams = [s for s in container.streams if s.type == "audio"]
                if not audio_streams:
                    raise ValueError("File contains no valid audio stream.")
        except Exception as e:
            if isinstance(e, ValueError):
                raise
            raise ValueError(f"Could not decode audio stream: {str(e)}")

    def transcribe_and_translate(self, file_path: str, original_filename: str = "audio.wav") -> Dict[str, Any]:
        """
        Transcribe audio in its original spoken language and translate non-English to English.
        Returns:
            {
                "success": True,
                "detected_language": "ta",
                "language_name": "Tamil",
                "language_probability": 0.98,
                "original_transcript": "...",
                "english_transcript": "...",
                "duration": 5.2,
                "is_translated": True
            }
        """
        self.validate_audio_file(file_path, original_filename)
        model = self.get_model()

yuva-resumebuddy-update
        t_start = time.time()
        audio_duration_hint = 0.0
        try:
            with av.open(file_path) as container:
                if container.duration:
                    audio_duration_hint = float(container.duration) / 1_000_000.0
        except Exception:
            pass

        # Use beam_size=5 for short recordings (<=60s) and fast greedy decoding (beam_size=1)
        # for long recordings (>60s) unless overridden via WHISPER_BEAM_SIZE.
        configured_beam = os.environ.get("WHISPER_BEAM_SIZE")
        if configured_beam:
            beam_size = max(1, int(configured_beam))
        else:
            beam_size = 1 if audio_duration_hint > 60 else 5

        logger.info(
            f"Starting Whisper transcription for '{original_filename}' "
            f"(duration~{audio_duration_hint:.1f}s, beam_size={beam_size})"
        )

        # Step 1: Transcribe original speech and detect language
        segments_orig, info = model.transcribe(
            file_path,
            task="transcribe",
            beam_size=beam_size,

        # Step 1: Transcribe original speech and detect language
        # task="transcribe" generates transcription in spoken language
        segments_orig, info = model.transcribe(
            file_path,
            task="transcribe",
            beam_size=5,
main
            vad_filter=True,
            vad_parameters=dict(min_silence_duration_ms=500)
        )
        orig_text_list = [seg.text.strip() for seg in segments_orig if seg.text.strip()]
        original_transcript = " ".join(orig_text_list).strip()

        if not original_transcript:
            raise ValueError("No audible speech could be recognized. Please speak clearly into the microphone or upload a clearer recording.")

        detected_lang = info.language or "en"
        lang_prob = float(info.language_probability) if info.language_probability is not None else 1.0
        lang_name = LANGUAGE_MAP.get(detected_lang, detected_lang.title())

        # Step 2: If language is not English, translate to English
 yuva-resumebuddy-update

 main
        if detected_lang != "en":
            segments_trans, _ = model.transcribe(
                file_path,
                task="translate",
 yuva-resumebuddy-update
                language=detected_lang,
                beam_size=beam_size,

                beam_size=5,
 main
                vad_filter=True,
                vad_parameters=dict(min_silence_duration_ms=500)
            )
            trans_text_list = [seg.text.strip() for seg in segments_trans if seg.text.strip()]
            english_transcript = " ".join(trans_text_list).strip()
            is_translated = True
            if not english_transcript:
                english_transcript = original_transcript
        else:
            english_transcript = original_transcript
            is_translated = False

 yuva-resumebuddy-update
        duration = float(info.duration) if hasattr(info, "duration") and info.duration else audio_duration_hint
        elapsed = time.time() - t_start
        logger.info(
            f"Finished Whisper transcription for '{original_filename}' in {elapsed:.2f}s "
            f"(lang={detected_lang}, prob={lang_prob:.3f}, translated={is_translated}, chars={len(english_transcript)})"
        )

        duration = float(info.duration) if hasattr(info, "duration") and info.duration else 0.0
 main

        return {
            "success": True,
            "detected_language": detected_lang,
            "language_name": lang_name,
            "language_probability": round(lang_prob, 3),
            "original_transcript": original_transcript,
            "english_transcript": english_transcript,
            "transcript": english_transcript,  # Primary transcript for extraction
            "duration": round(duration, 2),
            "is_translated": is_translated,
            "filename": original_filename
        }


# Global helper function
def transcribe_audio_file(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """Helper to process in-memory audio bytes safely with automatic cleanup."""
    suffix = os.path.splitext(filename)[1] or ".wav"
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
    try:
        temp_file.write(file_bytes)
        temp_file.flush()
        temp_file.close()

        service = WhisperService.get_instance()
        return service.transcribe_and_translate(temp_file.name, filename)
    finally:
        if os.path.exists(temp_file.name):
            try:
                os.remove(temp_file.name)
            except Exception as e:
                logger.warning(f"Failed to remove temp file {temp_file.name}: {e}")
