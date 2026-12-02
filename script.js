// DOM Elements
const sidebar = document.querySelector('.sidebar');
const sidebarToggle = document.getElementById('sidebarToggle');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const chatContainer = document.getElementById('chatContainer');
const welcomeScreen = document.getElementById('welcomeScreen');
const messagesContainer = document.getElementById('messagesContainer');
const newChatBtn = document.querySelector('.new-chat-btn');
const darkModeToggle = document.getElementById('darkModeToggle');

// State
let isTyping = false;
let conversationHistory = [];
let messageCount = 0;
let isGeneratingBackground = false;
let autoScrollEnabled = true;
let userScrolledManually = false;

// Config for background generation
const BACKGROUND_CONFIG = {
    triggerEveryN: 3,           // Generate background every N messages
    minLinesForTrigger: 2,      // Or when message has more than this many lines
    minCharsForTrigger: 100     // Or when message has more than this many characters
};

// Initialize
function init() {
    setupEventListeners();
    autoResizeTextarea();
    initTheme();
}

// Initialize theme from localStorage
function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    const isDark = savedTheme === 'dark' || savedTheme === null; // Default to dark
    
    darkModeToggle.checked = isDark;
    applyTheme(isDark);
}

// Apply theme
function applyTheme(isDark) {
    if (isDark) {
        document.documentElement.setAttribute('data-theme', 'dark');
    } else {
        document.documentElement.removeAttribute('data-theme');
    }
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

// Toggle theme
function toggleTheme() {
    const isDark = darkModeToggle.checked;
    applyTheme(isDark);
}

// Event Listeners
function setupEventListeners() {
    // Sidebar toggle
    sidebarToggle.addEventListener('click', toggleSidebar);

    // Message input
    messageInput.addEventListener('input', handleInputChange);
    messageInput.addEventListener('keydown', handleKeyDown);

    // Send button
    sendBtn.addEventListener('click', sendMessage);

    // New chat button
    newChatBtn.addEventListener('click', startNewChat);

    // Theme toggle
    darkModeToggle.addEventListener('change', toggleTheme);

    // Scroll detection - disable auto-scroll when user scrolls manually
    chatContainer.addEventListener('scroll', handleUserScroll);
    chatContainer.addEventListener('wheel', () => { userScrolledManually = true; });
    chatContainer.addEventListener('touchmove', () => { userScrolledManually = true; });

    // History items
    document.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', () => selectHistoryItem(item));
    });
}

// Sidebar Toggle
function toggleSidebar() {
    sidebar.classList.toggle('collapsed');
}

// Handle Input Change
function handleInputChange() {
    autoResizeTextarea();
    updateSendButton();
    // Auto-detect RTL for input
    messageInput.dir = getTextDirection(messageInput.value);
}

// Auto-resize textarea
function autoResizeTextarea() {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 200) + 'px';
}

// Update send button state
function updateSendButton() {
    const hasContent = messageInput.value.trim().length > 0;
    sendBtn.disabled = !hasContent || isTyping;
}

// Handle keyboard shortcuts
function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (!sendBtn.disabled) {
            sendMessage();
        }
    }
}

// Send message
function sendMessage() {
    const message = messageInput.value.trim();
    if (!message || isTyping) return;

    // Reset auto-scroll for new conversation turn
    resetAutoScroll();

    // Hide welcome screen
    welcomeScreen.classList.add('hidden');
    messagesContainer.classList.add('active');

    // Add user message
    addMessage(message, 'user');
    
    // Increment message count
    messageCount++;
    
    // Check if we should generate a background
    const shouldGenerate = shouldGenerateBackground(message);

    // Clear input
    messageInput.value = '';
    autoResizeTextarea();
    updateSendButton();

    // Start background generation IMMEDIATELY (in parallel with AI response)
    // Use the user's message as context - don't wait for AI response
    if (shouldGenerate) {
        generateBackgroundEarly(message);
    }

    // Get AI response from OpenAI (runs in parallel)
    getAIResponse(message);
}

// Send suggestion
function sendSuggestion(card) {
    const title = card.querySelector('span').textContent;
    const subtitle = card.querySelector('p').textContent;
    messageInput.value = `${title} ${subtitle}`;
    sendMessage();
}

// Add message to chat
function addMessage(content, role) {
    const message = document.createElement('div');
    message.className = `message ${role}`;
    
    // Detect text direction for RTL support (Hebrew, Arabic, etc.)
    const textDir = getTextDirection(content);
    
    const avatarContent = role === 'user' 
        ? '<span>U</span>' 
        : `<svg viewBox="0 0 41 41" fill="none" width="20" height="20">
            <path d="M37.5324 16.8707C37.9808 15.5241 38.1363 14.0974 37.9886 12.6859C37.8409 11.2744 37.3934 9.91076 36.676 8.68622C35.6126 6.83404 33.9882 5.3676 32.0373 4.4985C30.0864 3.62941 27.9098 3.40259 25.8215 3.85078C24.8796 2.7893 23.7219 1.94125 22.4257 1.36341C21.1295 0.785575 19.7249 0.491269 18.3058 0.500528C16.1708 0.495061 14.0893 1.16803 12.3614 2.42214C10.6335 3.67624 9.34853 5.44666 8.6917 7.47815C7.30085 7.76286 5.98686 8.3414 4.8377 9.17505C3.68854 10.0087 2.73073 11.0782 2.02839 12.312C0.956464 14.1591 0.498905 16.2988 0.721698 18.4228C0.944492 20.5467 1.83612 22.5449 3.268 24.1293C2.81966 25.4759 2.66413 26.9026 2.81182 28.3141C2.95951 29.7256 3.40701 31.0892 4.12437 32.3138C5.18791 34.1659 6.8123 35.6322 8.76321 36.5013C10.7141 37.3704 12.8907 37.5973 14.9789 37.1492C15.9208 38.2107 17.0786 39.0587 18.3747 39.6366C19.6709 40.2144 21.0755 40.5087 22.4946 40.4995C24.6307 40.5054 26.7133 39.8321 28.4418 38.5772C30.1704 37.3223 31.4556 35.5506 32.1119 33.5179C33.5027 33.2332 34.8167 32.6547 35.9659 31.821C37.1151 30.9873 38.0729 29.9178 38.7752 28.684C39.8462 26.8371 40.3034 24.6979 40.0804 22.5765C39.8574 20.455 38.9659 18.459 37.5765 16.8707H37.5324Z" fill="currentColor"/>
          </svg>`;

    message.innerHTML = `
        <div class="message-avatar">
            ${avatarContent}
        </div>
        <div class="message-content">
            <div class="message-bubble" dir="${textDir}">${escapeHtml(content)}</div>
        </div>
    `;

    messagesContainer.appendChild(message);
    // Force scroll for user messages, respect user scroll for others
    scrollToBottom(role === 'user');
}

// Add typing indicator
function addTypingIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'message assistant';
    indicator.id = 'typingIndicator';
    
    indicator.innerHTML = `
        <div class="message-avatar">
            <svg viewBox="0 0 41 41" fill="none" width="20" height="20">
                <path d="M37.5324 16.8707C37.9808 15.5241 38.1363 14.0974 37.9886 12.6859C37.8409 11.2744 37.3934 9.91076 36.676 8.68622C35.6126 6.83404 33.9882 5.3676 32.0373 4.4985C30.0864 3.62941 27.9098 3.40259 25.8215 3.85078C24.8796 2.7893 23.7219 1.94125 22.4257 1.36341C21.1295 0.785575 19.7249 0.491269 18.3058 0.500528C16.1708 0.495061 14.0893 1.16803 12.3614 2.42214C10.6335 3.67624 9.34853 5.44666 8.6917 7.47815C7.30085 7.76286 5.98686 8.3414 4.8377 9.17505C3.68854 10.0087 2.73073 11.0782 2.02839 12.312C0.956464 14.1591 0.498905 16.2988 0.721698 18.4228C0.944492 20.5467 1.83612 22.5449 3.268 24.1293C2.81966 25.4759 2.66413 26.9026 2.81182 28.3141C2.95951 29.7256 3.40701 31.0892 4.12437 32.3138C5.18791 34.1659 6.8123 35.6322 8.76321 36.5013C10.7141 37.3704 12.8907 37.5973 14.9789 37.1492C15.9208 38.2107 17.0786 39.0587 18.3747 39.6366C19.6709 40.2144 21.0755 40.5087 22.4946 40.4995C24.6307 40.5054 26.7133 39.8321 28.4418 38.5772C30.1704 37.3223 31.4556 35.5506 32.1119 33.5179C33.5027 33.2332 34.8167 32.6547 35.9659 31.821C37.1151 30.9873 38.0729 29.9178 38.7752 28.684C39.8462 26.8371 40.3034 24.6979 40.0804 22.5765C39.8574 20.455 38.9659 18.459 37.5765 16.8707H37.5324Z" fill="currentColor"/>
            </svg>
        </div>
        <div class="message-content">
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;

    messagesContainer.appendChild(indicator);
    scrollToBottom();
}

// Remove typing indicator
function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

// Get AI response from OpenAI API
async function getAIResponse(userMessage) {
    isTyping = true;
    updateSendButton();
    
    // Add user message to conversation history
    conversationHistory.push({
        role: 'user',
        content: userMessage
    });

    addTypingIndicator();

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                messages: [
                    { role: 'system', content: 'You are ChatGPT, a helpful AI assistant created by OpenAI. Be helpful, harmless, and honest.' },
                    ...conversationHistory
                ]
            })
        });

        if (!response.ok) {
            throw new Error('Failed to get response');
        }

        removeTypingIndicator();
        
        // Create assistant message element for streaming
        const assistantMessage = createAssistantMessage();
        const bubbleEl = assistantMessage.querySelector('.message-bubble');
        let fullResponse = '';

        // Read the stream
        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') continue;
                    
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.content) {
                            fullResponse += parsed.content;
                            // Update direction based on content for RTL support
                            bubbleEl.dir = getTextDirection(fullResponse);
                            bubbleEl.innerHTML = formatMessage(fullResponse);
                            scrollToBottom();
                        }
                    } catch (e) {
                        // Ignore parse errors for incomplete chunks
                    }
                }
            }
        }

        // Add to conversation history
        conversationHistory.push({
            role: 'assistant',
            content: fullResponse
        });

    } catch (error) {
        console.error('Error:', error);
        removeTypingIndicator();
        addMessage('Sorry, I encountered an error. Please try again.', 'assistant');
    }

    isTyping = false;
    updateSendButton();
}

// Create assistant message element for streaming
function createAssistantMessage() {
    const message = document.createElement('div');
    message.className = 'message assistant';
    
    message.innerHTML = `
        <div class="message-avatar">
            <svg viewBox="0 0 41 41" fill="none" width="20" height="20">
                <path d="M37.5324 16.8707C37.9808 15.5241 38.1363 14.0974 37.9886 12.6859C37.8409 11.2744 37.3934 9.91076 36.676 8.68622C35.6126 6.83404 33.9882 5.3676 32.0373 4.4985C30.0864 3.62941 27.9098 3.40259 25.8215 3.85078C24.8796 2.7893 23.7219 1.94125 22.4257 1.36341C21.1295 0.785575 19.7249 0.491269 18.3058 0.500528C16.1708 0.495061 14.0893 1.16803 12.3614 2.42214C10.6335 3.67624 9.34853 5.44666 8.6917 7.47815C7.30085 7.76286 5.98686 8.3414 4.8377 9.17505C3.68854 10.0087 2.73073 11.0782 2.02839 12.312C0.956464 14.1591 0.498905 16.2988 0.721698 18.4228C0.944492 20.5467 1.83612 22.5449 3.268 24.1293C2.81966 25.4759 2.66413 26.9026 2.81182 28.3141C2.95951 29.7256 3.40701 31.0892 4.12437 32.3138C5.18791 34.1659 6.8123 35.6322 8.76321 36.5013C10.7141 37.3704 12.8907 37.5973 14.9789 37.1492C15.9208 38.2107 17.0786 39.0587 18.3747 39.6366C19.6709 40.2144 21.0755 40.5087 22.4946 40.4995C24.6307 40.5054 26.7133 39.8321 28.4418 38.5772C30.1704 37.3223 31.4556 35.5506 32.1119 33.5179C33.5027 33.2332 34.8167 32.6547 35.9659 31.821C37.1151 30.9873 38.0729 29.9178 38.7752 28.684C39.8462 26.8371 40.3034 24.6979 40.0804 22.5765C39.8574 20.455 38.9659 18.459 37.5324 16.8707Z" fill="currentColor"/>
            </svg>
        </div>
        <div class="message-content">
            <div class="message-bubble"></div>
        </div>
    `;

    messagesContainer.appendChild(message);
    scrollToBottom();
    return message;
}

// Check if we should generate a new background
function shouldGenerateBackground(userMessage) {
    const lines = userMessage.split('\n').length;
    const chars = userMessage.length;
    
    // Always trigger on the first message
    if (messageCount === 1) {
        return true;
    }
    
    // Trigger on every N messages
    if (messageCount > 0 && messageCount % BACKGROUND_CONFIG.triggerEveryN === 0) {
        return true;
    }
    
    // Trigger on long messages
    if (lines > BACKGROUND_CONFIG.minLinesForTrigger || chars > BACKGROUND_CONFIG.minCharsForTrigger) {
        return true;
    }
    
    return false;
}

// Generate background EARLY - using user message immediately (parallel with AI response)
async function generateBackgroundEarly(userMessage) {
    if (isGeneratingBackground) return;
    
    isGeneratingBackground = true;
    console.log('🎨 Generating background EARLY based on user message...');
    
    // Show loading indicator
    showBackgroundLoading();
    
    try {
        // Use user message + any existing conversation for context
        // Don't wait for AI response - start immediately
        let context = `User's current message: ${userMessage}`;
        
        // Add previous context if available
        if (conversationHistory.length > 1) {
            const previousMessages = conversationHistory.slice(-4, -1);
            const prevContext = previousMessages
                .map(m => `${m.role}: ${m.content}`)
                .join('\n');
            context = `Previous conversation:\n${prevContext}\n\nUser's current message: ${userMessage}`;
        }
        
        const response = await fetch('/api/generate-background', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                conversationContext: context
            })
        });
        
        if (!response.ok) {
            throw new Error('Failed to generate background');
        }
        
        const data = await response.json();
        
        if (data.imageUrl) {
            applyBackground(data.imageUrl);
            console.log('✅ Background applied:', data.prompt);
        }
        
    } catch (error) {
        console.error('Background generation failed:', error);
    } finally {
        isGeneratingBackground = false;
        hideBackgroundLoading();
    }
}

// Generate and apply background image (legacy - uses full conversation)
async function generateBackground() {
    if (isGeneratingBackground || conversationHistory.length < 2) return;
    
    isGeneratingBackground = true;
    console.log('🎨 Generating background based on conversation...');
    
    // Show loading indicator
    showBackgroundLoading();
    
    try {
        // Get last few messages for context
        const recentMessages = conversationHistory.slice(-6);
        const context = recentMessages
            .map(m => `${m.role}: ${m.content}`)
            .join('\n');
        
        const response = await fetch('/api/generate-background', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                conversationContext: context
            })
        });
        
        if (!response.ok) {
            throw new Error('Failed to generate background');
        }
        
        const data = await response.json();
        
        if (data.imageUrl) {
            applyBackground(data.imageUrl);
            console.log('✅ Background applied:', data.prompt);
        }
        
    } catch (error) {
        console.error('Background generation failed:', error);
    } finally {
        isGeneratingBackground = false;
        hideBackgroundLoading();
    }
}

// Apply background image with smooth transition
function applyBackground(imageUrl) {
    const chatContainer = document.getElementById('chatContainer');
    const mainContent = document.querySelector('.main-content');
    
    // Preload the image
    const img = new Image();
    img.onload = () => {
        // Apply to main content with transition
        mainContent.style.setProperty('--bg-image', `url(${imageUrl})`);
        mainContent.classList.add('has-background');
    };
    img.src = imageUrl;
}

// Show background loading indicator
function showBackgroundLoading() {
    let indicator = document.getElementById('bgLoadingIndicator');
    if (!indicator) {
        indicator = document.createElement('div');
        indicator.id = 'bgLoadingIndicator';
        indicator.className = 'bg-loading-indicator';
        indicator.innerHTML = `
            <svg class="spinner" viewBox="0 0 24 24" width="16" height="16">
                <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none" stroke-dasharray="31.4" stroke-dashoffset="10"/>
            </svg>
            <span>Generating background...</span>
        `;
        document.querySelector('.main-header').appendChild(indicator);
    }
    indicator.classList.add('visible');
}

// Hide background loading indicator
function hideBackgroundLoading() {
    const indicator = document.getElementById('bgLoadingIndicator');
    if (indicator) {
        indicator.classList.remove('visible');
    }
}

// Format message with basic markdown support
function formatMessage(text) {
    // Escape HTML first
    let formatted = escapeHtml(text);
    
    // Code blocks
    formatted = formatted.replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>');
    
    // Inline code
    formatted = formatted.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
    
    // Bold
    formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Italic
    formatted = formatted.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    
    // Line breaks
    formatted = formatted.replace(/\n/g, '<br>');
    
    return formatted;
}

// Start new chat
function startNewChat() {
    messagesContainer.innerHTML = '';
    messagesContainer.classList.remove('active');
    welcomeScreen.classList.remove('hidden');
    messageInput.value = '';
    autoResizeTextarea();
    
    // Clear conversation history and reset counters
    conversationHistory = [];
    messageCount = 0;
    
    // Remove background
    document.querySelector('.main-content').classList.remove('has-background');
    
    // Update active history item
    document.querySelectorAll('.history-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector('.history-item').classList.add('active');
}

// Select history item
function selectHistoryItem(item) {
    document.querySelectorAll('.history-item').forEach(i => {
        i.classList.remove('active');
    });
    item.classList.add('active');
    
    // For demo purposes, just start a new chat
    // In a real app, this would load the conversation
}

// Handle user scroll - detect if user scrolled away from bottom
function handleUserScroll() {
    if (!userScrolledManually) return;
    
    const threshold = 100; // pixels from bottom
    const isAtBottom = chatContainer.scrollHeight - chatContainer.scrollTop - chatContainer.clientHeight < threshold;
    
    // If user scrolled back to bottom, re-enable auto-scroll
    if (isAtBottom) {
        autoScrollEnabled = true;
    } else {
        autoScrollEnabled = false;
    }
}

// Scroll to bottom of chat (respects user scroll)
function scrollToBottom(force = false) {
    if (force || autoScrollEnabled) {
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }
}

// Reset auto-scroll for new message
function resetAutoScroll() {
    autoScrollEnabled = true;
    userScrolledManually = false;
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Detect if text is RTL (Hebrew, Arabic, Persian, etc.)
function isRTL(text) {
    const rtlPattern = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    return rtlPattern.test(text);
}

// Get text direction
function getTextDirection(text) {
    return isRTL(text) ? 'rtl' : 'ltr';
}

// Make sendSuggestion globally accessible
window.sendSuggestion = sendSuggestion;

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', init);

