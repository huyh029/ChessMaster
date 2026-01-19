import 'dotenv/config';

const API_KEY = process.env.GEMINI_API_KEY;
console.log("API Key:", API_KEY ? `${API_KEY.substring(0, 10)}...` : "NOT SET");

async function testGemini() {
  const models = [
    "gemini-2.0-flash",
    "gemini-1.5-flash", 
    "gemini-1.5-flash-latest",
    "gemini-pro"
  ];

  for (const model of models) {
    console.log(`\n--- Testing model: ${model} ---`);
    
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;
      
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "Xin chào! Trả lời ngắn gọn." }] }],
          generationConfig: { maxOutputTokens: 100 }
        })
      });

      const result = await response.json();
      
      if (response.ok && result.candidates?.[0]?.content?.parts?.[0]?.text) {
        console.log("✅ SUCCESS!");
        console.log("Response:", result.candidates[0].content.parts[0].text.substring(0, 100));
        return model; // Return working model
      } else {
        console.log("❌ Failed:", result.error?.message || "Unknown error");
      }
    } catch (error) {
      console.log("❌ Error:", error.message);
    }
  }
  
  return null;
}

testGemini().then(workingModel => {
  if (workingModel) {
    console.log(`\n🎉 Working model found: ${workingModel}`);
  } else {
    console.log("\n😞 No working model found");
  }
});
