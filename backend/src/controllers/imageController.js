const { generateImage } = require('../services/openaiService');

/**
 * Build a Pollinations.ai image URL (free, no API key required).
 */
const getPollinationsUrl = (prompt, width, height, model = 'flux') => {
    const encoded = encodeURIComponent(prompt);
    return `https://image.pollinations.ai/prompt/${encoded}?width=${width}&height=${height}&model=${model}&nologo=true&seed=${Date.now()}`;
};

/**
 * Parse a WxH size string like '1024x1024' into { width, height }.
 */
const parseSize = (size) => {
    const [w, h] = (size || '1024x1024').split('x').map(Number);
    return { width: w || 1024, height: h || 1024 };
};

/**
 * Small helper for retry delays
 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * GET /api/image/proxy?url=...
 * Proxies external images (fixes CORS + preview issues)
 */
const proxyImage = async (req, res) => {
    try {
        const { url } = req.query;
        if (!url) return res.status(400).send('Missing URL');

        let response;

        // Retry a few times (Pollinations sometimes delays rendering)
        for (let i = 0; i < 3; i++) {
            response = await fetch(url);
            if (response.ok) break;
            await sleep(1000);
        }

        if (!response || !response.ok) {
            return res.status(500).send('Image not ready');
        }

        const contentType = response.headers.get('content-type') || 'image/png';
        res.setHeader('Content-Type', contentType);

        const buffer = await response.arrayBuffer();
        res.send(Buffer.from(buffer));

    } catch (err) {
        console.error('Proxy error:', err.message);
        res.status(500).send('Proxy error');
    }
};

/**
 * POST /api/image/generate
 */
const generate = async (req, res, next) => {
    try {
        const {
            prompt,
            size = '1024x1024',
            provider = 'pollinations',
            model = 'flux'
        } = req.body;

        if (!prompt) {
            return res.status(400).json({ error: 'Prompt is required' });
        }

        const baseUrl = `${req.protocol}://${req.get('host')}`;

        // 🟣 OpenAI DALL·E 3
        if (provider === 'dalle') {
            const imageUrl = await generateImage(prompt, size);

            // ALSO proxy DALL·E (good practice for consistency)
            const proxiedUrl = `${baseUrl}/api/image/proxy?url=${encodeURIComponent(imageUrl)}`;

            return res.json({
                imageUrl: proxiedUrl,
                provider: 'dalle'
            });
        }

        // ⚡ Pollinations (default)
        const { width, height } = parseSize(size);
        const rawUrl = getPollinationsUrl(prompt, width, height, model);

        // Return proxied URL instead of raw CDN URL
        const proxiedUrl = `${baseUrl}/api/image/proxy?url=${encodeURIComponent(rawUrl)}`;

        res.json({
            imageUrl: proxiedUrl,
            provider: 'pollinations'
        });

    } catch (err) {
        next(err);
    }
};

module.exports = {
    generate,
    proxyImage
};