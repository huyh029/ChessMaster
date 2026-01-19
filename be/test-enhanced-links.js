import AIService from './src/services/ai.service.js';

const testQuestions = [
  'Tôi muốn livestream, cung cấp đường link và hướng dẫn để livestream luôn',
  'Làm sao để bắt đầu chơi?',
  'Tôi muốn phân tích ván đấu',
  'Làm sao để kết bạn và chơi với bạn?',
  'Tôi muốn giải puzzle',
  'Hướng dẫn chơi với bot',
  'Link trang chủ là gì?',
  'Tôi muốn xem live stream',
  'Làm sao để thi đấu rank?',
  'Hướng dẫn sử dụng hệ thống'
];

console.log('🚀 Testing Enhanced AI with Direct Links and Instructions...\n');

for (let i = 0; i < testQuestions.length; i++) {
  const question = testQuestions[i];
  console.log(`${i + 1}. Q: "${question}"`);
  
  const response = AIService.generateIntelligentResponse(question, {
    userProfile: { rating: 1500 }
  });
  
  // Check if response contains links
  const hasLinks = response.includes('http://localhost:3001');
  const hasStepByStep = response.includes('1.') && response.includes('2.');
  
  console.log(`   A: ${response.substring(0, 250)}...`);
  console.log(`   📍 Contains Links: ${hasLinks ? '✅' : '❌'}`);
  console.log(`   📋 Step-by-step: ${hasStepByStep ? '✅' : '❌'}`);
  console.log('');
}

console.log('✅ Enhanced AI testing completed!');