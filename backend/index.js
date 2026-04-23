require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./src/db/connection');
const errorHandler = require('./src/middleware/errorHandler');

const chatRoutes = require('./src/routes/chatRoutes');
const historyRoutes = require('./src/routes/historyRoutes');
const imageRoutes = require('./src/routes/imageRoutes');
const audioRoutes = require('./src/routes/audioRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json({ limit: '20mb' })); // large limit for base64 images
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/chat', chatRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/image', imageRoutes);
app.use('/api/audio', audioRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Global error handler (must be last)
app.use(errorHandler);

// Connect to DB then start server
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
});
