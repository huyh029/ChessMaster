// Test Groq API - Free, fast, no credit card needed
// Get API key at: https://console.groq.com/keys

async function testGroq() {
  // Test with a sample key format - you need to get your own
  const API_KEY = process.env.GROQ_API_KEY || "your_api_key_here";
  
  console.log("Testing Groq API...");
  
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: "Bạn là trợ lý AI thân thiện. Trả lời bằng tiếng Việt." },
          { role: "user", content: "Xin chào!" }
        ],
        max_tokens: 100
      })
    });

    const result = await response.json();
    console.log("Status:", response.status);
    console.log("Result:", JSON.stringify(result, null, 2));
    
    if (result.choices?.[0]?.message?.content) {
      console.log("\n✅ SUCCESS!");
      console.log("Response:", result.choices[0].message.content);
    }
  } catch (error) {
    console.log("❌ Error:", error.message);
  }
}

testGroq();
