import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Mic,
  Square,
  Play,
  RotateCcw,
  Sparkles,
  FileText,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Wand2,
  Briefcase,
  User,
  GraduationCap,
  Code,
  Layers,
  ArrowRight,
  ArrowLeft,
  Upload,
  Globe,
  HelpCircle,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Languages
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { resumeService } from '../../../services/resumeService';
import { ResumeData, normalizeResumeData, TranscriptionResult } from '../../../types/resume';

interface ResumeBuddyCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (title: string, resumeData: ResumeData) => void;
}

type Mode = 'select' | 'text' | 'voice' | 'review';
type VoiceInputMethod = 'record' | 'upload';

const POPULAR_ROLES = [
  'Software Developer',
  'AI/ML Engineer',
  'Python Developer',
  'Data Analyst',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Engineer',
];

const SAMPLE_TEXT =
  "My name is Arun Kumar. I completed B.E. Computer Science. I know Python, Java and SQL. I developed a hospital management system and completed a Python internship.";

export const ResumeBuddyCreationModal: React.FC<ResumeBuddyCreationModalProps> = ({
  isOpen,
  onClose,
  onComplete,
}) => {
  const [mode, setMode] = useState<Mode>('select');
  const [targetRole, setTargetRole] = useState('Software Developer');
  const [resumeTitle, setResumeTitle] = useState('');

  // Text Mode state
  const [userText, setUserText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);

  // Voice Mode state
  const [voiceMethod, setVoiceMethod] = useState<VoiceInputMethod>('record');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  // Transcription state
  const [transcript, setTranscript] = useState('');
  const [originalTranscript, setOriginalTranscript] = useState('');
  const [transcriptionMeta, setTranscriptionMeta] = useState<TranscriptionResult | null>(null);
  const [transcriptView, setTranscriptView] = useState<'english' | 'original'>('english');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribingElapsed, setTranscribingElapsed] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const transcribeTimerRef = useRef<any>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioUrlRef = useRef<string | null>(null);
  const timerRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const replaceAudioUrl = (nextUrl: string | null) => {
    if (audioUrlRef.current && audioUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(audioUrlRef.current);
    }
    audioUrlRef.current = nextUrl;
    setAudioUrl(nextUrl);
  };

  const stopActiveStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  // Extracted Data Review State
  const [extractedData, setExtractedData] = useState<ResumeData | null>(null);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [clarificationQuestions, setClarificationQuestions] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) {
      resetState();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (transcribeTimerRef.current) clearInterval(transcribeTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore cleanup stop errors
        }
      }
      stopActiveStream();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  const resetState = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop errors during reset
      }
    }
    stopActiveStream();
    replaceAudioUrl(null);
    setMode('select');
    setVoiceMethod('record');
    setTargetRole('Software Developer');
    setResumeTitle('');
    setUserText('');
    setTranscript('');
    setOriginalTranscript('');
    setTranscriptionMeta(null);
    setTranscriptView('english');
    setAudioBlob(null);
    setUploadedFile(null);
    setIsRecording(false);
    setIsExtracting(false);
    setIsTranscribing(false);
    setTranscribingElapsed(0);
    setRecordingTime(0);
    setExtractedData(null);
    setMissingFields([]);
    setClarificationQuestions([]);
    setMicError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (timerRef.current) clearInterval(timerRef.current);
    if (transcribeTimerRef.current) clearInterval(transcribeTimerRef.current);
  };

  // ── Voice Recording Logic ──────────────────────────────────────────────────
  const startRecording = async () => {
    setMicError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Audio recording is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stopActiveStream();
      mediaStreamRef.current = stream;
      
      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
        mimeType = 'audio/ogg';
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        setUploadedFile(null); // Ensure new recording is never shadowed by a prior uploaded file
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        replaceAudioUrl(url);
        setTranscript('');
        setOriginalTranscript('');
        setTranscriptionMeta(null);

        // Stop all tracks to release mic
        stream.getTracks().forEach((track) => track.stop());
        if (mediaStreamRef.current === stream) {
          mediaStreamRef.current = null;
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Microphone error:', err);
      const msg = err.name === 'NotAllowedError' 
        ? 'Microphone permission denied. Please allow microphone access.'
        : err.message || 'Failed to access microphone.';
      setMicError(msg);
      toast.error(msg);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      if (transcribeTimerRef.current) clearInterval(transcribeTimerRef.current);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validExtensions = ['.mp3', '.wav', '.m4a', '.webm', '.ogg', '.opus', '.aac', '.flac'];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!validExtensions.includes(ext)) {
      toast.error(`Unsupported audio format. Supported: ${validExtensions.join(', ')}`);
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error('File size exceeds maximum limit of 25 MB.');
      return;
    }

    setUploadedFile(file);
    setAudioBlob(file);
    const url = URL.createObjectURL(file);
    replaceAudioUrl(url);
    setTranscript('');
    setOriginalTranscript('');
    setTranscriptionMeta(null);
    toast.success(`Selected: ${file.name}`);
  };

  const handleTranscribeAudio = async () => {
    if (isTranscribing) return; // Prevent duplicate concurrent transcription requests

    let fileToTranscribe: File | null = null;

    if (uploadedFile) {
      fileToTranscribe = uploadedFile;
    } else if (audioBlob) {
      const ext = audioBlob.type.includes('mp4') ? 'm4a' : audioBlob.type.includes('ogg') ? 'ogg' : 'webm';
      fileToTranscribe = new File([audioBlob], `recorded_audio.${ext}`, { type: audioBlob.type });
    }

    if (!fileToTranscribe) {
      toast.error('Please record your voice or upload an audio file first.');
      return;
    }

    setIsTranscribing(true);
    setTranscribingElapsed(0);
    if (transcribeTimerRef.current) clearInterval(transcribeTimerRef.current);
    transcribeTimerRef.current = setInterval(() => {
      setTranscribingElapsed((prev) => prev + 1);
    }, 1000);

    try {
      toast.loading(
        'Transcribing audio with Multilingual Whisper... Longer recordings (5–10 min) may take a few minutes.',
        { id: 'transcribe' }
      );
      const result = await resumeService.transcribeAudio(fileToTranscribe);

      const finalEnglish = (result.english_transcript || result.transcript || '').trim();
      const finalOriginal = (result.original_transcript || result.transcript || '').trim();
      if (!finalEnglish && !finalOriginal) {
        toast.error(
          'Transcription returned empty text. No audible speech was detected — please upload a clearer recording.',
          { id: 'transcribe' }
        );
        return;
      }

      setTranscriptionMeta(result);
      setTranscript(finalEnglish || finalOriginal);
      setOriginalTranscript(finalOriginal || finalEnglish);
      setTranscriptView('english');

      toast.success(
        result.is_translated
          ? `Transcribed from ${result.language_name || 'speech'} & translated to English!`
          : 'Speech transcribed successfully!',
        { id: 'transcribe' }
      );
    } catch (err: any) {
      console.error('Transcription error:', err);
      const status = err.response?.status;
      const serverMsg = err.response?.data?.message || err.response?.data?.detail;
      let msg: string;
      if (err.code === 'ECONNABORTED' || status === 504) {
        msg = serverMsg || 'Transcription timed out. Please try a shorter recording or retry.';
      } else if (err.code === 'ERR_NETWORK' || status === 503) {
        msg = serverMsg || 'Transcription backend is unavailable. Please ensure Spring Boot and Python AI services are running.';
      } else if (status === 413) {
        msg = serverMsg || 'Uploaded audio file is too large (max 25 MB).';
      } else if (status === 400) {
        msg = serverMsg || 'Unsupported or invalid audio file. Please upload MP3, WAV, M4A, OGG, or WEBM audio.';
      } else if (status === 502 || status === 500) {
        msg = serverMsg || 'Whisper processing failed while transcribing this audio file.';
      } else {
        msg = serverMsg || err.message || 'Speech transcription failed.';
      }
      toast.error(msg, { id: 'transcribe' });
    } finally {
      if (transcribeTimerRef.current) {
        clearInterval(transcribeTimerRef.current);
        transcribeTimerRef.current = null;
      }
      setIsTranscribing(false);
    }
  };

  // ── Text / Transcript Processing Pipeline ─────────────────────────────────
  const handleProcessText = async (inputText: string) => {
    if (!inputText.trim()) {
      toast.error('Please enter or transcribe information about yourself.');
      return;
    }

    setIsExtracting(true);
    setExtractedData(null);
    setMissingFields([]);
    setClarificationQuestions([]);
    try {
      toast.loading('Analyzing background & extracting structured resume details...', { id: 'extract' });
      
      const result = await resumeService.extractFromText(inputText, targetRole);
      setExtractedData(result.resumeData);
      setMissingFields(result.missing_fields || []);
      setClarificationQuestions(result.clarification_questions || []);
      setMode('review');
      toast.success('Information extracted! Review and confirm details below.', { id: 'extract' });
    } catch (err: any) {
      console.error('Extraction error:', err);
      const msg = err.response?.data?.detail || 'Failed to extract resume details.';
      toast.error(msg, { id: 'extract' });
    } finally {
      setIsExtracting(false);
    }
  };

  const handleFinalConfirm = async () => {
    if (!extractedData) return;

    try {
      toast.loading('Finalizing ATS-friendly resume...', { id: 'generate' });
      const enhancedData = await resumeService.generateEnhancedResume(
        extractedData,
        targetRole,
        extractedData.template || 'modern_ats'
      );
      
      const title = resumeTitle.trim() || `${targetRole || 'Professional'} Resume`;
      onComplete(title, enhancedData);
      toast.success('Resume created successfully!', { id: 'generate' });
      onClose();
    } catch (err: any) {
      toast.error('Failed to generate resume.');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-3xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl shadow-2xl overflow-hidden my-8"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-800 gradient-hero text-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-md">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold">ResumeBuddy Studio</h2>
                <p className="text-xs text-blue-100">Multilingual ATS Resume Generator (Text, Audio & Manual Entry)</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">

            {/* ── STEP 1: MODE SELECTION ────────────────────────────────────────── */}
            {mode === 'select' && (
              <div className="space-y-6">
                <div className="text-center space-y-2 max-w-md mx-auto">
                  <h3 className="text-xl font-black text-gray-900 dark:text-gray-100">CREATE YOUR RESUME</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Choose how you want to provide your background information. All options generate a full ATS-friendly resume across all 3 templates.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Option 1: Text */}
                  <motion.div
                    whileHover={{ y: -4 }}
                    onClick={() => setMode('text')}
                    className="p-6 rounded-2xl border-2 border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 bg-white dark:bg-gray-900 cursor-pointer shadow-sm hover:shadow-xl transition-all space-y-4 group"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Edit3 className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-bold text-sm text-gray-900 dark:text-gray-100">✍️ Write About Yourself</h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                        Type or paste a free-form paragraph about your education, skills, projects, and goals.
                      </p>
                    </div>
                    <div className="pt-2 flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400">
                      Start writing <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </motion.div>

                  {/* Option 2: Voice */}
                  <motion.div
                    whileHover={{ y: -4 }}
                    onClick={() => setMode('voice')}
                    className="p-6 rounded-2xl border-2 border-gray-200 dark:border-gray-800 hover:border-purple-500 dark:hover:border-purple-500 bg-white dark:bg-gray-900 cursor-pointer shadow-sm hover:shadow-xl transition-all space-y-4 group"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Mic className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-bold text-sm text-gray-900 dark:text-gray-100">🎙️ Create With Voice</h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                        Record voice or upload audio in English, Tamil, Hindi, Telugu, and 10+ Indian languages with Whisper STT.
                      </p>
                    </div>
                    <div className="pt-2 flex items-center gap-1 text-xs font-bold text-purple-600 dark:text-purple-400">
                      Start recording / upload <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </motion.div>

                  {/* Option 3: Manual Entry */}
                  <motion.div
                    whileHover={{ y: -4 }}
                    onClick={() => {
                      onComplete('My Resume', normalizeResumeData(null));
                      onClose();
                    }}
                    className="p-6 rounded-2xl border-2 border-gray-200 dark:border-gray-800 hover:border-emerald-500 dark:hover:border-emerald-500 bg-white dark:bg-gray-900 cursor-pointer shadow-sm hover:shadow-xl transition-all space-y-4 group"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-bold text-sm text-gray-900 dark:text-gray-100">📋 Manual Entry</h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                        Fill in standard form fields step-by-step using our interactive resume workspace.
                      </p>
                    </div>
                    <div className="pt-2 flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      Open Form Editor <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </motion.div>
                </div>
              </div>
            )}

            {/* ── STEP 2A: TEXT INPUT MODE ──────────────────────────────────────── */}
            {mode === 'text' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setMode('select')}
                    className="flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-gray-900 dark:hover:text-gray-100"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to options
                  </button>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    ✍️ Mode 1: Text-Based Creation
                  </span>
                </div>

                {/* Target Role */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Target Job Role</label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Software Developer, AI/ML Engineer, Data Analyst"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {POPULAR_ROLES.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setTargetRole(role)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                          targetRole === role
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Free Form Textarea */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                      Write About Yourself & Your Background
                    </label>
                    <button
                      type="button"
                      onClick={() => setUserText(SAMPLE_TEXT)}
                      className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" /> Try Sample Background
                    </button>
                  </div>

                  <textarea
                    rows={6}
                    value={userText}
                    onChange={(e) => setUserText(e.target.value)}
                    placeholder="Example: My name is Arun Kumar. I completed B.E. Computer Science. I know Python, Java and SQL. I developed a hospital management system and completed a Python internship..."
                    className="w-full p-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm leading-relaxed focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                  />
                  <p className="text-[11px] text-gray-500">
                    Include your degree, skills, projects, and experience. The AI strictly extracts only what you state without inventing details.
                  </p>
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    onClick={() => setMode('select')}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleProcessText(userText)}
                    disabled={isExtracting || !userText.trim()}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold text-white gradient-primary shadow-md hover:opacity-90 disabled:opacity-50"
                  >
                    {isExtracting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Extracting Facts...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4" /> Extract & Review
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 2B: VOICE INPUT MODE ────────────────────────────────────── */}
            {mode === 'voice' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setMode('select')}
                    className="flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-gray-900 dark:hover:text-gray-100"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to options
                  </button>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 flex items-center gap-1">
                    <Languages className="w-3.5 h-3.5" /> Mode 2: Multilingual Voice & Audio
                  </span>
                </div>

                {/* Target Role */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Target Job Role</label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Software Developer, AI/ML Engineer, Data Analyst"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-medium focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>

                {/* Method Switch: Record vs Upload */}
                <div className="flex items-center gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl max-w-xs">
                  <button
                    type="button"
                    onClick={() => setVoiceMethod('record')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                      voiceMethod === 'record'
                        ? 'bg-white dark:bg-gray-900 text-purple-600 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" /> Record Mic
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceMethod('upload')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                      voiceMethod === 'upload'
                        ? 'bg-white dark:bg-gray-900 text-purple-600 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload Audio File
                  </button>
                </div>

                {/* Supported Languages strip */}
                <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/30 text-[11px] text-purple-800 dark:text-purple-300 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 shrink-0 text-purple-600" />
                  <span>
                    Supported: <b>English, Tamil, Hindi, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Urdu</b> & Tanglish/Hinglish.
                  </span>
                </div>

                {/* Recorder Control Widget */}
                {voiceMethod === 'record' && (
                  <div className="p-6 rounded-2xl border-2 border-dashed border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 text-center space-y-4">
                    {micError && (
                      <div className="p-3 rounded-xl bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 text-xs font-medium flex items-center justify-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" /> {micError}
                      </div>
                    )}

                    {!isRecording && !audioBlob && (
                      <div className="space-y-3">
                        <div
                          className="w-16 h-16 mx-auto rounded-full bg-purple-600 text-white flex items-center justify-center shadow-lg hover:scale-105 transition-transform cursor-pointer"
                          onClick={startRecording}
                        >
                          <Mic className="w-8 h-8" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-gray-900 dark:text-gray-100">Click to start voice recording</h4>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Speak naturally in English or any Indian language (e.g. Tamil, Hindi). Whisper will transcribe and translate it.
                          </p>
                        </div>
                      </div>
                    )}

                    {isRecording && (
                      <div className="space-y-3">
                        <div className="relative w-16 h-16 mx-auto rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg animate-pulse">
                          <Square className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <div className="text-red-600 font-extrabold text-sm flex items-center justify-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
                            Recording Audio ({formatTime(recordingTime)})
                          </div>
                          <button
                            onClick={stopRecording}
                            className="px-5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors shadow-md"
                          >
                            🔴 Stop Recording
                          </button>
                        </div>
                      </div>
                    )}

                    {audioBlob && !isRecording && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-center gap-3">
                          {audioUrl && <audio controls src={audioUrl} className="h-10" />}
                          <button
                            onClick={startRecording}
                            className="p-2.5 rounded-xl border border-gray-300 dark:border-gray-700 hover:bg-gray-200 text-xs font-semibold flex items-center gap-1"
                          >
                            <RotateCcw className="w-4 h-4" /> Re-record
                          </button>
                        </div>
                        <button
                          onClick={handleTranscribeAudio}
                          disabled={isTranscribing}
                          className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 shadow-md transition-colors disabled:opacity-50 inline-flex items-center gap-2"
                        >
                          {isTranscribing ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" /> Transcribing ({formatTime(transcribingElapsed)})...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4" /> Transcribe & Translate Recording
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Upload Audio File Widget */}
                {voiceMethod === 'upload' && (
                  <div className="p-6 rounded-2xl border-2 border-dashed border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 text-center space-y-4">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".mp3,.wav,.m4a,.webm,.ogg,.opus,.aac,.flac"
                      onChange={handleFileUpload}
                      className="hidden"
                    />

                    {!uploadedFile ? (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="space-y-3 cursor-pointer py-4 hover:scale-[1.01] transition-transform"
                      >
                        <div className="w-16 h-16 mx-auto rounded-full bg-purple-100 dark:bg-purple-900/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-md">
                          <Upload className="w-8 h-8" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-gray-900 dark:text-gray-100">Click to upload an audio recording</h4>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Supported formats: MP3, WAV, M4A, WEBM, OGG (Max 25 MB)
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="p-3 bg-white dark:bg-gray-800 rounded-xl border border-purple-200 dark:border-purple-800 flex items-center justify-between max-w-md mx-auto">
                          <div className="flex items-center gap-2 text-left truncate">
                            <FileText className="w-5 h-5 text-purple-600 shrink-0" />
                            <div className="truncate">
                              <p className="text-xs font-bold text-gray-900 dark:text-gray-100 truncate">{uploadedFile.name}</p>
                              <p className="text-[10px] text-gray-500">{(uploadedFile.size / 1024).toFixed(1)} KB</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-xs font-bold text-purple-600 hover:underline shrink-0"
                          >
                            Change
                          </button>
                        </div>

                        {audioUrl && (
                          <div className="flex justify-center">
                            <audio controls src={audioUrl} className="h-10" />
                          </div>
                        )}

                        <button
                          onClick={handleTranscribeAudio}
                          disabled={isTranscribing}
                          className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 shadow-md transition-colors disabled:opacity-50 inline-flex items-center gap-2"
                        >
                          {isTranscribing ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" /> Processing with Whisper ({formatTime(transcribingElapsed)})...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4" /> Transcribe & Translate File
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Multilingual Transcription Result Area */}
                {(transcript || isTranscribing) && (
                  <div className="space-y-3 pt-2">
                    {transcriptionMeta && (
                      <div className="flex flex-wrap items-center justify-between p-3 rounded-xl bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 text-xs">
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4 text-purple-600" />
                          <span className="font-medium text-gray-700 dark:text-gray-300">
                            Spoken Language: <b className="text-purple-700 dark:text-purple-300">{transcriptionMeta.language_name || transcriptionMeta.detected_language}</b>
                            {transcriptionMeta.language_probability && ` (${Math.round(transcriptionMeta.language_probability * 100)}% confidence)`}
                          </span>
                        </div>
                        {transcriptionMeta.is_translated && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-200 text-purple-900 dark:bg-purple-900 dark:text-purple-200">
                            Translated into English
                          </span>
                        )}
                      </div>
                    )}

                    {/* View Switch: English vs Original */}
                    {transcriptionMeta?.is_translated && (
                      <div className="flex gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setTranscriptView('english')}
                          className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                            transcriptView === 'english'
                              ? 'bg-purple-600 text-white'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          English Translation (Used for Resume)
                        </button>
                        <button
                          type="button"
                          onClick={() => setTranscriptView('original')}
                          className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                            transcriptView === 'original'
                              ? 'bg-purple-600 text-white'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          Original Spoken Transcript ({transcriptionMeta.language_name})
                        </button>
                      </div>
                    )}

                    {transcriptView === 'english' ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                            <FileText className="w-4 h-4 text-purple-600" /> Editable English Transcript
                          </label>
                          <span className="text-[11px] text-gray-400">Review & edit details before extraction</span>
                        </div>
                        <textarea
                          rows={5}
                          value={transcript}
                          onChange={(e) => setTranscript(e.target.value)}
                          placeholder="Whisper transcript will appear here..."
                          className="w-full p-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm leading-relaxed focus:ring-2 focus:ring-purple-500 outline-none resize-none"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                          <Languages className="w-4 h-4 text-purple-600" /> Original Spoken Speech ({transcriptionMeta?.language_name})
                        </label>
                        <div className="w-full p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-sm leading-relaxed text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                          {originalTranscript}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    onClick={() => setMode('select')}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleProcessText(transcript)}
                    disabled={isExtracting || !transcript.trim()}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 shadow-md disabled:opacity-50"
                  >
                    {isExtracting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Extracting Facts...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4" /> Extract & Review
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 3: REVIEW EXTRACTED INFORMATION ───────────────────────── */}
            {mode === 'review' && extractedData && (
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
                  <div>
                    <h3 className="text-base font-extrabold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" /> Review Extracted Resume Information
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Verify facts extracted by AI. Missing information has not been fabricated; please fill in any missing details.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Step 2 of 2
                  </span>
                </div>

                {/* Clarification Alert for Missing Essentials */}
                {clarificationQuestions.length > 0 && (
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-xs">
                      <HelpCircle className="w-4 h-4 shrink-0 text-amber-600" />
                      <span>Missing Details & Follow-up Questions:</span>
                    </div>
                    {missingFields.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {missingFields.map((f, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200"
                          >
                            + {f}
                          </span>
                        ))}
                      </div>
                    )}
                    <ul className="text-xs text-amber-900 dark:text-amber-200/90 list-disc list-inside space-y-1 pt-1">
                      {clarificationQuestions.map((q, idx) => (
                        <li key={idx}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Personal & Target Role */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-blue-500" /> Full Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Arun Kumar"
                      value={extractedData.personal_details.name}
                      onChange={(e) =>
                        setExtractedData({
                          ...extractedData,
                          personal_details: { ...extractedData.personal_details, name: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-blue-500" /> Target Job Role
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Software Developer"
                      value={extractedData.personal_details.job_title}
                      onChange={(e) => {
                        setTargetRole(e.target.value);
                        setExtractedData({
                          ...extractedData,
                          personal_details: { ...extractedData.personal_details, job_title: e.target.value },
                        });
                      }}
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-blue-500" /> Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. arun.kumar@example.com"
                      value={extractedData.personal_details.email}
                      onChange={(e) =>
                        setExtractedData({
                          ...extractedData,
                          personal_details: { ...extractedData.personal_details, email: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-blue-500" /> Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. +91 98765 43210"
                      value={extractedData.personal_details.phone}
                      onChange={(e) =>
                        setExtractedData({
                          ...extractedData,
                          personal_details: { ...extractedData.personal_details, phone: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-medium outline-none"
                    />
                  </div>
                </div>

                {/* Summary */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-yellow-500" /> Professional Summary
                  </label>
                  <textarea
                    rows={3}
                    value={extractedData.summary}
                    onChange={(e) => setExtractedData({ ...extractedData, summary: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs leading-relaxed outline-none resize-none"
                  />
                </div>

                {/* Skills */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                    <Code className="w-3.5 h-3.5 text-purple-500" /> Extracted Skills ({extractedData.skills.length})
                  </label>
                  {extractedData.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50">
                      {extractedData.skills.map((skill, index) => (
                        <span
                          key={index}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-200"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic">No skills mentioned. You can add them in the full editor.</p>
                  )}
                </div>

                {/* Education & Projects Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-xs text-gray-900 dark:text-gray-100">
                      <GraduationCap className="w-4 h-4 text-emerald-500" /> Education ({extractedData.education.length})
                    </div>
                    {extractedData.education.length > 0 ? (
                      extractedData.education.map((edu, idx) => (
                        <div key={idx} className="text-xs text-gray-600 dark:text-gray-400 border-l-2 border-emerald-500 pl-2 space-y-0.5">
                          <p className="font-bold text-gray-900 dark:text-gray-200">{edu.degree || 'Degree'}</p>
                          {edu.institution && <p className="text-[11px]">{edu.institution}</p>}
                          {edu.year && <p className="text-[11px] text-gray-400">Class of {edu.year}</p>}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-gray-400 italic">No formal education stated.</p>
                    )}
                  </div>

                  <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-xs text-gray-900 dark:text-gray-100">
                      <Layers className="w-4 h-4 text-blue-500" /> Projects ({extractedData.projects.length})
                    </div>
                    {extractedData.projects.length > 0 ? (
                      extractedData.projects.map((proj, idx) => (
                        <div key={idx} className="text-xs text-gray-600 dark:text-gray-400 border-l-2 border-blue-500 pl-2">
                          <span className="font-bold text-gray-900 dark:text-gray-200">{proj.title}</span>
                          {proj.tech && <span className="text-[11px] text-gray-500"> ({proj.tech})</span>}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-gray-400 italic">No projects stated.</p>
                    )}
                  </div>
                </div>

                {/* Experience / Internships Summary Card if present */}
                {extractedData.experience.length > 0 && (
                  <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-xs text-gray-900 dark:text-gray-100">
                      <Briefcase className="w-4 h-4 text-purple-500" /> Experience / Internships ({extractedData.experience.length})
                    </div>
                    {extractedData.experience.map((exp, idx) => (
                      <div key={idx} className="text-xs text-gray-600 dark:text-gray-400 border-l-2 border-purple-500 pl-2">
                        <span className="font-bold text-gray-900 dark:text-gray-200">{exp.role}</span>
                        {exp.company && <span className="text-gray-600"> at {exp.company}</span>}
                        {exp.duration && <span className="text-gray-400"> ({exp.duration})</span>}
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2 flex items-center justify-between border-t border-gray-100 dark:border-gray-800">
                  <button
                    onClick={() => setMode('select')}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    Back to Start
                  </button>

                  <button
                    onClick={handleFinalConfirm}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold text-white gradient-primary shadow-lg hover:opacity-90"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Open Resume Workspace
                  </button>
                </div>
              </div>
            )}

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
