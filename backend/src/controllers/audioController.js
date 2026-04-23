const { textToSpeech, speechToText } = require('../services/openaiService');

/**
 * POST /api/audio/tts
 * Converts text to speech, returns audio/mpeg stream.
 */
const tts = async (req, res, next) => {
  try {
    const { text, voice = 'alloy' } = req.body;
    if (!text) return res.status(400).json({ error: 'Text is required' });

    const audioBuffer = await textToSpeech(text, voice);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', audioBuffer.length);
    res.end(audioBuffer);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/audio/stt
 * Accepts an audio file (multipart), returns transcription text.
 */
const stt = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Audio file is required' });
    const text = await speechToText(req.file.buffer, req.file.originalname);
    res.json({ text });
  } catch (err) {
    next(err);
  }
};

module.exports = { tts, stt };
