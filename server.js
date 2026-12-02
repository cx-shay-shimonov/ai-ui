require('dotenv').config();
const express = require('express');
const OpenAI = require('openai');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize OpenAI with API key from environment
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Chat endpoint - proxies requests to OpenAI
app.post('/api/chat', async (req, res) => {
    try {
        const { messages } = req.body;

        if (!messages || !Array.isArray(messages)) {
            return res.status(400).json({ error: 'Messages array is required' });
        }

        // Set headers for streaming
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const stream = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: messages,
            stream: true,
        });

        for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
                res.write(`data: ${JSON.stringify({ content })}\n\n`);
            }
        }

        res.write('data: [DONE]\n\n');
        res.end();

    } catch (error) {
        console.error('OpenAI API Error:', error);
        
        // If headers haven't been sent yet, send error response
        if (!res.headersSent) {
            res.status(500).json({ 
                error: 'Failed to get response from AI',
                details: error.message 
            });
        } else {
            res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
            res.end();
        }
    }
});

// Generate background image based on conversation
app.post('/api/generate-background', async (req, res) => {
    try {
        const { conversationContext } = req.body;

        if (!conversationContext) {
            return res.status(400).json({ error: 'Conversation context is required' });
        }

        const modelName = 'gpt';
        const modelVersion = '4o-mini';
        const model = `${modelName}-${modelVersion}`;
        // First, ask GPT to create an image prompt based on the conversation
        const promptResponse = await openai.chat.completions.create({
            // model: 'gpt-4o-mini',
            model: model,
            messages: [
                {
                    role: 'system',
                    content: `You are an expert at creating DALL-E image prompts. Based on the conversation context provided, create a single, visually stunning image prompt that captures the mood and theme of the discussion. The image should be VIVID, COLORFUL, and STRIKING - with rich, saturated colors and dramatic visual impact. Output ONLY the image prompt, nothing else. Make it artistic, bold, and memorable. Add "vivid colors, dramatic lighting, high contrast, vibrant, cinematic, artistic, visually striking" to ensure maximum visual impact.`
                },
                {
                    role: 'user',
                    content: `Create an image prompt based on this conversation:\n\n${conversationContext}`
                }
            ],
            max_tokens: 150
        });

        const imagePrompt = promptResponse.choices[0]?.message?.content?.trim();
        console.log('🎨 Generated image prompt:', imagePrompt);

        // Generate image with DALL-E
        const imageResponse = await openai.images.generate({
            model: 'dall-e-3',
            prompt: imagePrompt,
            n: 1,
            size: '1792x1024',
            quality: 'standard',
            style: 'vivid'
        });

        const imageUrl = imageResponse.data[0]?.url;
        console.log('🖼️ Generated image URL:', imageUrl);

        res.json({ 
            success: true, 
            imageUrl,
            prompt: imagePrompt 
        });

    } catch (error) {
        console.error('Image generation error:', error);
        res.status(500).json({ 
            error: 'Failed to generate image',
            details: error.message 
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        hasApiKey: !!process.env.OPENAI_API_KEY 
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
    console.log(`📁 Serving static files from: ${__dirname}`);
    
    if (!process.env.OPENAI_API_KEY) {
        console.warn('⚠️  Warning: OPENAI_API_KEY not found in environment');
    } else {
        console.log('✅ OpenAI API key loaded from .env');
    }
});

