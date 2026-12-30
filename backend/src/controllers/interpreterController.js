import Appointment from '../models/Appointment.js';

const normalizeLang = (lang) => {
  if (!lang || lang === 'auto') return 'auto';
  const short = String(lang).split('-')[0].toLowerCase();
  if (short === 'raj') return 'mwr';
  return short;
};

const translateViaGoogle = async (text, sl, tl) => {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
    sl
  )}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;

  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) {
    throw new Error(`Google translate HTTP ${response.status}`);
  }
  const data = await response.json();
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Unexpected Google translate response');
  }
  return data[0].map((part) => part?.[0] || '').join('').trim();
};

const translateViaMyMemory = async (text, sl, tl) => {
  const fallbackMap = { mwr: 'hi', bho: 'hi', mai: 'hi' };
  const source = sl === 'auto' ? 'en' : fallbackMap[sl] || sl;
  const target = fallbackMap[tl] || tl;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=${encodeURIComponent(`${source}|${target}`)}`;

  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) {
    throw new Error(`MyMemory HTTP ${response.status}`);
  }
  const data = await response.json();
  const translated = data?.responseData?.translatedText;
  if (!translated) {
    throw new Error('Unexpected MyMemory response');
  }
  return translated.trim();
};

export const translateText = async (req, res) => {
  try {
    const { text, sourceLang = 'auto', targetLang = 'en' } = req.body;

    if (!text || !String(text).trim()) {
      return res.status(400).json({ message: 'Text to translate is required' });
    }

    const cleanText = String(text).trim();
    const sl = normalizeLang(sourceLang);
    const tl = normalizeLang(targetLang);

    if (sl !== 'auto' && sl === tl) {
      return res.json({
        translatedText: cleanText,
        sourceLang: sl,
        targetLang: tl,
        provider: 'passthrough',
      });
    }

    try {
      const translatedText = await translateViaGoogle(cleanText, sl, tl);
      return res.json({
        translatedText: translatedText || cleanText,
        sourceLang: sl,
        targetLang: tl,
        provider: 'google',
      });
    } catch {
      try {
        const translatedText = await translateViaMyMemory(cleanText, sl, tl);
        return res.json({
          translatedText: translatedText || cleanText,
          sourceLang: sl,
          targetLang: tl,
          provider: 'mymemory',
        });
      } catch {
        return res.json({
          translatedText: cleanText,
          sourceLang: sl,
          targetLang: tl,
          provider: 'fallback',
          warning: 'Translation service unreachable; showing original text.',
        });
      }
    }
  } catch (error) {
    console.error('Translate Error:', error);
    res.status(500).json({ message: error.message || 'Translation failed' });
  }
};

export const getInterpreterHistory = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.appointmentId).select(
      'interpreterTranscript patient doctor'
    );
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    res.json({ messages: appointment.interpreterTranscript || [] });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to load interpreter history' });
  }
};

export const saveInterpreterMessage = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const msg = req.body;
    if (!msg?.originalText) {
      return res.status(400).json({ message: 'Message content is required' });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const exists = appointment.interpreterTranscript.some((m) => m.id === msg.id);
    if (!exists) {
      appointment.interpreterTranscript.push({
        id: msg.id || `${Date.now()}`,
        senderId: msg.senderId || req.user._id.toString(),
        senderName: msg.senderName || req.user.name,
        senderRole: msg.senderRole || req.user.role,
        originalText: msg.originalText,
        translatedText: msg.translatedText || msg.originalText,
        sourceLang: msg.sourceLang || 'en-IN',
        targetLang: msg.targetLang || 'hi-IN',
        timestamp: msg.timestamp || new Date().toISOString(),
      });
      await appointment.save();
    }

    res.status(201).json({ saved: true });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to save interpreter message' });
  }
};
