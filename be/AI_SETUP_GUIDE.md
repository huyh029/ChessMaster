# AI-Enhanced Chatbot Setup Guide

## Overview

The chatbot now supports multiple free AI providers to deliver more intelligent and versatile responses. Here's how to set up and use different AI services.

## Free AI Providers Supported

### 1. Ollama (Recommended - Completely Free & Local)

**Best option for privacy and unlimited usage**

#### Installation:
1. Download Ollama from https://ollama.ai/
2. Install and start the service
3. Pull a model: `ollama pull llama2` or `ollama pull codellama`
4. The service runs on `http://localhost:11434`

#### Advantages:
- ✅ Completely free and unlimited
- ✅ Runs locally (no data sent to external servers)
- ✅ Fast responses
- ✅ Multiple models available (llama2, codellama, mistral, etc.)
- ✅ No API keys required

#### Models to try:
```bash
ollama pull llama2          # General purpose (3.8GB)
ollama pull llama2:7b       # Smaller version (3.8GB)
ollama pull codellama       # Code-focused (3.8GB)
ollama pull mistral         # Fast and efficient (4.1GB)
ollama pull phi             # Very small model (1.6GB)
```

### 2. Hugging Face Inference API

**Good free tier with various models**

#### Setup:
1. Create account at https://huggingface.co/
2. Get free API token from https://huggingface.co/settings/tokens
3. Add to environment: `HUGGING_FACE_TOKEN=your_token_here`

#### Free Tier Limits:
- 1,000 requests per month
- Rate limited but sufficient for testing

#### Supported Models:
- `microsoft/DialoGPT-medium` - Conversational AI
- `gpt2` - Text generation
- `deepset/roberta-base-squad2` - Question answering

### 3. Together AI (Optional)

**Free tier available**

#### Setup:
1. Sign up at https://api.together.xyz/
2. Get API key
3. Add to environment: `TOGETHER_API_KEY=your_key_here`

### 4. Cohere (Optional)

**Free tier with good models**

#### Setup:
1. Sign up at https://cohere.ai/
2. Get API key
3. Add to environment: `COHERE_API_KEY=your_key_here`

## Environment Variables

Create or update your `.env` file:

```env
# Optional - for enhanced AI responses
HUGGING_FACE_TOKEN=your_hf_token_here
TOGETHER_API_KEY=your_together_key_here
COHERE_API_KEY=your_cohere_key_here

# Ollama settings (if using custom host)
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama2
```

## Testing AI Providers

### 1. Test API Endpoint
```bash
curl http://localhost:5000/api/chatbot/test-ai
```

### 2. Test Script
```bash
cd be
node test-ai-providers.js
```

### 3. Check Logs
The chatbot will log which AI provider is being used:
- `AI_RESPONSE_GENERATED` - AI response successful
- `AI_RESPONSE_ERROR` - AI failed, using fallback

## AI Response Flow

1. **User sends message** → Chatbot receives input
2. **Context building** → Recent messages + user profile
3. **AI providers tried in order:**
   - Ollama (local) - **Highest priority**
   - Hugging Face - **Free tier**
   - Other providers - **Backup options**
4. **Fallback** → Rule-based responses if all AI fails
5. **Response formatting** → Clean up and add suggestions

## Customizing AI Behavior

### System Prompt
Edit `AI_SYSTEM_PROMPT` in `be/src/services/ai.service.js`:

```javascript
static CHESS_SYSTEM_PROMPT = `You are a helpful chess assistant...`;
```

### Model Selection
Change models in `AI_PROVIDERS` configuration:

```javascript
static AI_PROVIDERS = {
  HUGGING_FACE: {
    models: {
      chat: "microsoft/DialoGPT-medium", // Change this
      text: "gpt2"
    }
  }
};
```

### Response Length
Adjust `max_tokens` in provider methods:

```javascript
parameters: {
  max_length: 200, // Increase for longer responses
  temperature: 0.7 // 0.1 = focused, 0.9 = creative
}
```

## Monitoring AI Usage

### Logs to Watch
```bash
# Successful AI responses
AI_RESPONSE_GENERATED: { userId, messageLength }

# AI failures (will use fallback)
AI_RESPONSE_ERROR: error_details

# Provider availability
AI_PROVIDER_TEST: { ollama: 'Available', huggingFace: 'Available' }
```

### Performance Metrics
- Response time: AI responses may take 1-3 seconds
- Fallback rate: Monitor how often AI fails
- User satisfaction: Track conversation length and engagement

## Troubleshooting

### Ollama Issues
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Restart Ollama service
ollama serve

# Pull missing model
ollama pull llama2
```

### Hugging Face Issues
- Check API token validity
- Verify rate limits not exceeded
- Try different models if one is unavailable

### General Issues
- Check internet connection for external APIs
- Verify environment variables are loaded
- Check server logs for detailed error messages

## Best Practices

### 1. Ollama Setup (Recommended)
- Install Ollama for best experience
- Use `llama2` or `mistral` for good balance of speed/quality
- Keep Ollama running as a service

### 2. Fallback Strategy
- Always have rule-based fallback working
- Test AI providers regularly
- Monitor response quality

### 3. Performance
- Cache common responses
- Set reasonable timeouts (5-10 seconds)
- Use smaller models for faster responses

### 4. Privacy
- Prefer local models (Ollama) for sensitive data
- Be aware that external APIs may log requests
- Consider user consent for AI features

## Example Responses

### Without AI (Rule-based):
```
User: "How can I get better at chess?"
Bot: "📚 How to Improve at Chess: 1. Solve puzzles daily..."
```

### With AI (Enhanced):
```
User: "How can I get better at chess?"
Bot: "🏆 Great question! Improving at chess is a journey that requires consistent practice and the right approach. Here are the most effective methods:

**Daily Practice:**
- Solve 10-15 tactical puzzles each day to sharpen your pattern recognition
- Play at least one game with analysis afterward

**Study Structure:**
- Learn basic endgames (King + Pawn, basic checkmates)
- Study one opening deeply rather than many superficially
- Analyze your losses to understand recurring mistakes

**Use ChessMaster Features:**
- Review every game with our analysis engine
- Try different time controls to improve different skills
- Challenge players slightly stronger than you

The key is consistency - 30 minutes daily beats 3 hours once a week! 🎯"

Suggestions: ["Solve daily puzzles", "Analyze your games", "Study basic endgames"]
```

## Conclusion

The AI-enhanced chatbot provides much more natural, contextual, and helpful responses while maintaining the reliability of rule-based fallbacks. Ollama is highly recommended for the best free experience.