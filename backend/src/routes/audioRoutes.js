const express = require('express');
const multer = require('multer');
const router = express.Router();
const { tts, stt } = require('../controllers/audioController');

// Store audio in memory buffer for Whisper
const upload = multer({ storage: multer.memoryStorage() });

router.post('/tts', tts);
router.post('/stt', upload.single('audio'), stt);

module.exports = router;
