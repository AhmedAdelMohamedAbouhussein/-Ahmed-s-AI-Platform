const express = require('express');
const router = express.Router();
const { generate, proxyImage } = require('../controllers/imageController');

router.post('/generate', generate);
router.get('/proxy', proxyImage);

module.exports = router;
