import AIService from './src/services/ai.service.js';

const testQuestions = [
  'ChessMaster có những tính năng gì?',
  'Hệ thống này hoạt động như thế nào?',
  'Tôi có thể live stream được không?',
  'Làm sao để kết bạn trong ứng dụng?',
  'Local mode là gì?',
  'Bot mode có mấy mức độ?',
  'Rank mode hoạt động ra sao?',
  'Puzzle trong hệ thống này như thế nào?',
  'Thông báo hoạt động như thế nào?',
  'Ứng dụng này có gì đặc biệt?'
];

console.log('🤖 Testing ChessMaster System Knowledge...\n');

for (let i = 0; i < testQuestions.length; i++) {
  const question = testQuestions[i];
  console.log(`${i + 1}. Q: "${question}"`);
  
  const response = AIService.generateIntelligentResponse(question, {
    userProfile: { rating: 1500 }
  });
  
  console.log(`   A: ${response.substring(0, 200)}...`);
  console.log('');
}

console.log('✅ System knowledge test completed!');