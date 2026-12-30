import React, { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import {
  Languages,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
  Copy,
  FilePlus2,
  Radio,
  Sparkles,
  ArrowLeftRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';

const LANGUAGES = [
  { code: 'en-IN', label: 'English' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)' },
  { code: 'mwr-IN', label: 'Rajasthani (राजस्थानी)', speechCode: 'hi-IN' },
  { code: 'bn-IN', label: 'Bengali (বাংলা)' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)' },
  { code: 'te-IN', label: 'Telugu (తెలుగు)' },
  { code: 'mr-IN', label: 'Marathi (मराठी)' },
  { code: 'gu-IN', label: 'Gujarati (ગુજરાતી)' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'ml-IN', label: 'Malayalam (മലയാളം)' },
  { code: 'pa-IN', label: 'Punjabi (ਪੰਜਾਬੀ)' },
  { code: 'or-IN', label: 'Odia (ଓଡ଼ିଆ)', speechCode: 'hi-IN' },
  { code: 'as-IN', label: 'Assamese (অসমীয়া)', speechCode: 'bn-IN' },
  { code: 'ur-IN', label: 'Urdu (اردو)' },
  { code: 'bho-IN', label: 'Bhojpuri (भोजपुरी)', speechCode: 'hi-IN' },
  { code: 'mai-IN', label: 'Maithili (मैथिली)', speechCode: 'hi-IN' },
  { code: 'ne-NP', label: 'Nepali (नेपाली)' },
  { code: 'es-ES', label: 'Spanish (Español)' },
  { code: 'fr-FR', label: 'French (Français)' },
  { code: 'de-DE', label: 'German (Deutsch)' },
  { code: 'ar-SA', label: 'Arabic (العربية)' },
  { code: 'zh-CN', label: 'Chinese (中文)' },
];

const QUICK_PHRASES = {
  doctor: [
    'Where does it hurt?',
    'How long have you had these symptoms?',
    'Do you have any allergies to medications?',
    'Please take this medicine after meals.',
  ],
  patient: [
    'I have a fever and headache.',
    'The pain started two days ago.',
    'I am allergic to penicillin.',
    'Could you please repeat that?',
  ],
};

const getLangLabel = (code) =>
  LANGUAGES.find((l) => l.code === code)?.label.split(' ')[0] || code;

const getSpeechLang = (code) =>
  LANGUAGES.find((l) => l.code === code)?.speechCode || code || 'en-IN';

const isSafariBrowser = () => {
  if (typeof navigator === 'undefined') return false;
  return /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
};

const RealtimeInterpreter = ({
  isOpen,
  onClose,
  appointment,
  currentUser,
  onInsertNotes,
  onNewMessage,
  embedded = false,
}) => {
  const defaultMyLang = currentUser?.role === 'doctor' ? 'en-IN' : 'hi-IN';
  const defaultTargetLang = currentUser?.role === 'doctor' ? 'hi-IN' : 'en-IN';

  const [myLang, setMyLang] = useState(defaultMyLang);
  const [targetLang, setTargetLang] = useState(defaultTargetLang);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [connected, setConnected] = useState(false);
  const [peerStatus, setPeerStatus] = useState('');
  const [translating, setTranslating] = useState(false);

  const socketRef = useRef(null);
  const recognitionRef = useRef(null);
  const shouldListenRef = useRef(false);
  const latestInterimRef = useRef('');
  const restartTimerRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const lastSentRef = useRef({ text: '', at: 0 });
  const messagesEndRef = useRef(null);
  const myLangRef = useRef(myLang);
  const targetLangRef = useRef(targetLang);
  const autoSpeakRef = useRef(autoSpeak);
  const onNewMessageRef = useRef(onNewMessage);

  useEffect(() => {
    onNewMessageRef.current = onNewMessage;
  }, [onNewMessage]);

  useEffect(() => {
    myLangRef.current = myLang;
  }, [myLang]);

  useEffect(() => {
    targetLangRef.current = targetLang;
  }, [targetLang]);

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  const unlockAudio = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.resume();
    } catch {
      // Ignore
    }
  }, []);

  const speakText = useCallback((text, langCode) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      setTimeout(() => {
        const utterance = new SpeechSynthesisUtterance(text);
        const targetCode = getSpeechLang(langCode || 'en-IN');
        utterance.lang = targetCode;
        utterance.rate = 1;

        const voices = synth.getVoices();
        if (voices.length > 0) {
          const shortLang = targetCode.split('-')[0].toLowerCase();
          const exactVoice = voices.find(
            (v) => v.lang.toLowerCase() === targetCode.toLowerCase()
          );
          const prefixVoice = voices.find((v) =>
            v.lang.toLowerCase().startsWith(shortLang)
          );
          if (exactVoice || prefixVoice) {
            utterance.voice = exactVoice || prefixVoice;
          }
        }

        synth.speak(utterance);
      }, 60);
    } catch {
      // Ignore TTS errors on unsupported browsers
    }
  }, []);

  const translateAndSend = useCallback(
    async (rawText) => {
      const text = String(rawText || '').trim();
      if (!text || !appointment?._id) return;

      const now = Date.now();
      if (
        lastSentRef.current.text === text &&
        now - lastSentRef.current.at < 2500
      ) {
        return;
      }
      lastSentRef.current = { text, at: now };

      const sourceLang = myLangRef.current;
      const destLang = targetLangRef.current;
      setTranslating(true);

      try {
        const { data } = await api.post('/interpreter/translate', {
          text,
          sourceLang,
          targetLang: destLang,
        });

        if (data.warning) {
          toast.error(data.warning);
        }

        const payload = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          appointmentId: appointment._id,
          senderId: currentUser?._id,
          senderName: currentUser?.name || 'User',
          senderRole: currentUser?.role || 'patient',
          originalText: text,
          translatedText: data.translatedText || text,
          sourceLang,
          targetLang: destLang,
          timestamp: new Date().toISOString(),
        };

        if (socketRef.current?.connected) {
          socketRef.current.emit('interpreter-message', payload);
        } else {
          setMessages((prev) => [...prev, payload]);
        }

        // Persist message to MongoDB
        api.post(`/interpreter/${appointment._id}/message`, payload).catch(() => {});
      } catch (err) {
        toast.error(err.response?.data?.message || 'Translation failed');
      } finally {
        setTranslating(false);
      }
    },
    [appointment?._id, currentUser?._id, currentUser?.name, currentUser?.role]
  );

  // Connect Socket.IO & load persisted history when modal opens
  useEffect(() => {
    if (!isOpen || !appointment?._id) return;
    setMessages([]);
    setPeerStatus('');

    api
      .get(`/interpreter/${appointment._id}/history`)
      .then((res) => {
        if (Array.isArray(res.data?.messages)) {
          setMessages(res.data.messages);
        }
      })
      .catch(() => {});

    const socket = io({
      path: '/socket.io',
      transports: ['polling', 'websocket'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join-consultation', {
        appointmentId: appointment._id,
        role: currentUser?.role,
        name: currentUser?.name,
        language: myLangRef.current,
      });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('interpreter-history', (history) => {
      if (Array.isArray(history)) {
        setMessages(history);
      }
    });

    socket.on('participant-joined', ({ name, role, language }) => {
      if (role !== currentUser?.role) {
        setPeerStatus(`${role === 'doctor' ? 'Doctor' : 'Patient'} (${name}) is in the session`);
        if (language && language !== myLangRef.current) {
          setTargetLang(language);
        }
      }
    });

    socket.on('participant-left', ({ name, role }) => {
      if (role !== currentUser?.role) {
        setPeerStatus(`${name || 'Participant'} left the session`);
      }
    });

    socket.on('participant-language', ({ role, language }) => {
      if (role !== currentUser?.role && language) {
        setTargetLang(language);
      }
    });

    socket.on('interpreter-typing', ({ role, name, isSpeaking }) => {
      if (role !== currentUser?.role) {
        setPeerStatus(isSpeaking ? `${name} is speaking...` : '');
      }
    });

    socket.on('interpreter-message', async (msg) => {
      const isMine =
        msg.senderId && currentUser?._id
          ? msg.senderId === currentUser._id
          : msg.senderRole === currentUser?.role;

      let displayTranslated = msg.translatedText;

      if (!isMine && msg.targetLang !== myLangRef.current && msg.sourceLang !== myLangRef.current) {
        try {
          const { data } = await api.post('/interpreter/translate', {
            text: msg.originalText,
            sourceLang: msg.sourceLang,
            targetLang: myLangRef.current,
          });
          displayTranslated = data.translatedText || msg.translatedText;
        } catch {
          // Keep original translated text
        }
      }

      const enriched = { ...msg, localTranslation: displayTranslated };
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, enriched];
      });

      if (onNewMessageRef.current) {
        onNewMessageRef.current({
          ...enriched,
          isMine,
          displayText:
            msg.sourceLang === myLangRef.current ? msg.originalText : displayTranslated,
        });
      }

      if (!isMine && autoSpeakRef.current) {
        const toSpeak = msg.sourceLang === myLangRef.current ? msg.originalText : displayTranslated;
        speakText(toSpeak, myLangRef.current);
      }
    });

    return () => {
      socket.emit('leave-consultation', {
        appointmentId: appointment._id,
        role: currentUser?.role,
        name: currentUser?.name,
      });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isOpen, appointment?._id, currentUser?._id, currentUser?.name, currentUser?.role, speakText]);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, interimText]);

  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    if (latestInterimRef.current.trim()) {
      const pending = latestInterimRef.current.trim();
      latestInterimRef.current = '';
      translateAndSend(pending);
    }
    setIsListening(false);
    setInterimText('');
    if (socketRef.current?.connected && appointment?._id) {
      socketRef.current.emit('interpreter-typing', {
        appointmentId: appointment._id,
        role: currentUser?.role,
        name: currentUser?.name,
        isSpeaking: false,
      });
    }
  }, [appointment?._id, currentUser?.name, currentUser?.role, translateAndSend]);

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }, [isOpen, stopListening]);

  const flushInterimNow = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    const pending = latestInterimRef.current.trim();
    if (pending) {
      latestInterimRef.current = '';
      setInterimText('');
      translateAndSend(pending);
      // Restart recognition session cleanly so flushed words don't repeat in next interim
      if (recognitionRef.current && shouldListenRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }
    }
  }, [translateAndSend]);

  const startRecognitionSession = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error('Voice recognition is not supported in this browser. Use Chrome/Edge/Safari or type below.');
      shouldListenRef.current = false;
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = getSpeechLang(myLangRef.current);
    // Safari works much more reliably with continuous=false + auto-restart
    recognition.continuous = !isSafariBrowser();
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      setIsListening(true);
      socketRef.current?.emit('interpreter-typing', {
        appointmentId: appointment?._id,
        role: currentUser?.role,
        name: currentUser?.name,
        isSpeaking: true,
      });
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        // Pick highest confidence alternative
        let bestAlt = event.results[i][0];
        for (let j = 1; j < event.results[i].length; j++) {
          if (event.results[i][j].confidence > bestAlt.confidence) {
            bestAlt = event.results[i][j];
          }
        }
        const transcript = bestAlt.transcript;
        if (event.results[i].isFinal) {
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }
          latestInterimRef.current = '';
          setInterimText('');
          if (transcript.trim()) {
            translateAndSend(transcript);
          }
        } else {
          interim += transcript;
        }
      }
      if (interim.trim()) {
        latestInterimRef.current = interim;
        setInterimText(interim);
        // Auto-flush after 1.6s of silence so user doesn't wait forever for isFinal
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          flushInterimNow();
        }, 1600);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        toast.error('Microphone permission denied. Please allow mic access in browser settings.');
        shouldListenRef.current = false;
        setIsListening(false);
        return;
      }
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        toast.error(`Microphone error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      // Flush any interim transcript Safari didn't mark final before ending
      if (latestInterimRef.current.trim()) {
        const pending = latestInterimRef.current.trim();
        latestInterimRef.current = '';
        setInterimText('');
        translateAndSend(pending);
      }

      if (shouldListenRef.current) {
        restartTimerRef.current = setTimeout(() => {
          if (shouldListenRef.current) {
            startRecognitionSession();
          }
        }, 150);
      } else {
        setIsListening(false);
        setInterimText('');
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      shouldListenRef.current = false;
      setIsListening(false);
    }
  }, [appointment?._id, currentUser?.name, currentUser?.role, flushInterimNow, translateAndSend]);

  const toggleListening = () => {
    unlockAudio();
    if (isListening || shouldListenRef.current) {
      stopListening();
      return;
    }
    shouldListenRef.current = true;
    startRecognitionSession();
  };

  const handleMyLangChange = (newLang) => {
    setMyLang(newLang);
    if (isListening || shouldListenRef.current) stopListening();
    socketRef.current?.emit('language-changed', {
      appointmentId: appointment._id,
      role: currentUser?.role,
      language: newLang,
    });
  };

  const handleSwapLanguages = () => {
    const prevMy = myLang;
    const prevTarget = targetLang;
    setMyLang(prevTarget);
    setTargetLang(prevMy);
    if (isListening || shouldListenRef.current) stopListening();
    socketRef.current?.emit('language-changed', {
      appointmentId: appointment._id,
      role: currentUser?.role,
      language: prevTarget,
    });
  };

  const handleSendText = (e) => {
    e.preventDefault();
    unlockAudio();
    if (!inputText.trim()) return;
    const text = inputText;
    setInputText('');
    translateAndSend(text);
  };

  const buildTranscriptText = () =>
    messages
      .map(
        (m) =>
          `[${m.senderName} (${getLangLabel(m.sourceLang)} → ${getLangLabel(
            m.targetLang
          )})]: ${m.originalText} | Translation: ${m.localTranslation || m.translatedText}`
      )
      .join('\n');

  const handleCopyTranscript = async () => {
    if (messages.length === 0) return toast.error('No transcript messages yet');
    await navigator.clipboard.writeText(buildTranscriptText());
    toast.success('Bilingual transcript copied!');
  };

  const handleInsertNotes = () => {
    if (messages.length === 0) return toast.error('No transcript messages yet');
    onInsertNotes?.(buildTranscriptText());
    toast.success('Transcript added to consultation notes');
  };

  if (!isOpen || !appointment) return null;

  const peerName =
    currentUser?.role === 'doctor'
      ? appointment.patient?.name || 'Patient'
      : `Dr. ${appointment.doctor?.name || 'Doctor'}`;

  const phrases = QUICK_PHRASES[currentUser?.role] || QUICK_PHRASES.patient;

  const panelContent = (
    <div
      className={
        embedded
          ? 'bg-white rounded-2xl w-full h-full border border-slate-200 flex flex-col overflow-hidden'
          : 'bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-hidden'
      }
    >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-teal-700 to-emerald-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold">Realtime Medical Interpreter</h3>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    connected
                      ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/30'
                      : 'bg-amber-400/20 text-amber-100'
                  }`}
                >
                  <Radio className="w-2.5 h-2.5" />
                  {connected ? 'Live Sync' : 'Connecting...'}
                </span>
              </div>
              <p className="text-xs text-teal-100">
                Session with {peerName} • {appointment.appointmentDate} ({appointment.timeSlot})
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-white/90 cursor-pointer"
            title="Close Interpreter"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language Controls */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600">I speak:</span>
              <select
                value={myLang}
                onChange={(e) => handleMyLangChange(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-800"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleSwapLanguages}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              title="Swap languages"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Translate to:</span>
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-800"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                setAutoSpeak((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                autoSpeak
                  ? 'bg-teal-50 text-teal-700 border-teal-200'
                  : 'bg-white text-slate-500 border-slate-200'
              }`}
            >
              {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {autoSpeak ? 'Auto-Speak ON' : 'Auto-Speak OFF'}
            </button>

            <button
              type="button"
              onClick={handleCopyTranscript}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Copy Transcript"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>

            {onInsertNotes && (
              <button
                type="button"
                onClick={handleInsertNotes}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Add to Notes
              </button>
            )}
          </div>
        </div>

        {/* Peer Activity Banner */}
        {peerStatus && (
          <div className="px-6 py-1.5 bg-emerald-50 border-b border-emerald-100 text-[11px] font-medium text-emerald-700 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" />
            {peerStatus}
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-slate-50/50 min-h-[260px]">
          {messages.length === 0 && !interimText && (
            <div className="text-center py-12 text-slate-400">
              <Languages className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">
                Real-Time Voice &amp; Text Interpreter Ready
              </p>
              <p className="text-xs mt-1 max-w-md mx-auto">
                Click the microphone to speak in {getLangLabel(myLang)}, or type a message below.
                Your words are translated live for {peerName}.
              </p>
            </div>
          )}

          {messages.map((msg) => {
            const isMine =
              msg.senderId && currentUser?._id
                ? msg.senderId === currentUser._id
                : msg.senderRole === currentUser?.role;
            const translated = msg.localTranslation || msg.translatedText;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 shadow-sm border ${
                    isMine
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-white text-slate-800 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider ${
                        isMine ? 'text-teal-100' : 'text-slate-400'
                      }`}
                    >
                      {msg.senderName} • {getLangLabel(msg.sourceLang)} → {getLangLabel(msg.targetLang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        unlockAudio();
                        speakText(translated, isMine ? msg.targetLang : myLang);
                      }}
                      className={`p-1 rounded hover:bg-black/10 cursor-pointer ${
                        isMine ? 'text-teal-100' : 'text-slate-500'
                      }`}
                      title="Play translated audio"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-sm font-medium leading-snug">
                    {isMine ? msg.originalText : translated}
                  </p>

                  <p
                    className={`text-xs mt-1.5 pt-1.5 border-t ${
                      isMine
                        ? 'border-teal-500/60 text-teal-100'
                        : 'border-slate-100 text-slate-500'
                    }`}
                  >
                    {isMine ? `Translated: ${translated}` : `Original: ${msg.originalText}`}
                  </p>
                </div>
              </div>
            );
          })}

          {interimText && (
            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl px-4 py-2.5 bg-teal-50 border border-teal-200 text-teal-800 text-xs flex items-center gap-3">
                <span className="italic">Listening: &ldquo;{interimText}...&rdquo;</span>
                <button
                  type="button"
                  onClick={flushInterimNow}
                  className="px-2 py-0.5 rounded-md bg-teal-600 text-white font-semibold not-italic hover:bg-teal-700 cursor-pointer shrink-0"
                >
                  Send now
                </button>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {isListening && (
          <div className="px-6 py-1.5 bg-rose-50 border-t border-rose-100 text-[11px] font-semibold text-rose-700 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
            Listening in {getLangLabel(myLang)}... Pause briefly to auto-translate &amp; send.
          </div>
        )}

        {/* Quick Medical Phrases */}
        <div className="px-6 py-2 bg-white border-t border-slate-100 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-semibold text-slate-400 shrink-0">Quick:</span>
          {phrases.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => {
                unlockAudio();
                translateAndSend(phrase);
              }}
              disabled={translating}
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-[11px] font-medium text-slate-600 shrink-0 transition cursor-pointer"
            >
              {phrase}
            </button>
          ))}
        </div>

        {/* Input + Mic Bar */}
        <form
          onSubmit={handleSendText}
          className="px-6 py-4 bg-white border-t border-slate-200 flex items-center gap-3"
        >
          <button
            type="button"
            onClick={toggleListening}
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition cursor-pointer ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse shadow-lg shadow-rose-500/30'
                : 'bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200'
            }`}
            title={isListening ? 'Stop Voice Input' : `Speak in ${getLangLabel(myLang)}`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Type or speak in ${getLangLabel(myLang)}...`}
            className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
          />

          <button
            type="submit"
            disabled={translating || !inputText.trim()}
            className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {translating ? 'Translating...' : 'Send'}
          </button>
        </form>
      </div>
  );

  if (embedded) {
    return panelContent;
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      {panelContent}
    </div>
  );
};

export default RealtimeInterpreter;
