require('dotenv').config();
const { OpenAI } = require('openai');
const fs = require('fs-extra');
const path = require('path');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function generateMindMap() {
  const prompt = await fs.readFile(path.join(__dirname, '../prompts/mindmap-prompt.txt'), 'utf8');
  
  console.log('Generating Mind Map using OpenAI...');
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
    });

    const content = response.choices[0].message.content;
    let mermaidCode = content;
    const match = content.match(/```(?:mermaid)?\n?([\s\S]*?)```/);
    if (match) {
        mermaidCode = match[1];
    }
    mermaidCode = mermaidCode.trim()
        .replace(/direction (TB|LR)\s*\n/g, '')
        .replace(/TB CyberStore Testing/g, 'root((CyberStore Testing))')
        .replace(/subgraph (.*?)\n([\s\S]*?)end/g, '  $1\n$2');

    const outputPath = path.join(__dirname, '../reports/mindmap.mmd');
    await fs.ensureDir(path.dirname(outputPath));
    await fs.writeFile(outputPath, mermaidCode);

    console.log('Mind Map generated successfully at ai-tester/reports/mindmap.mmd');
  } catch (error) {
    console.error('AI Generation skipped or failed. Using fallback mock mind map.');
    const mockMap = `mindmap
  root((CyberStore Testing))
    Functionality
      Shop
        Product Listing
        Add to Cart
      Cart
        Update Quantity
        Remove Item
        Total Calculation
      Checkout
        Form Validation
        Place Order
    Edge Cases
      Empty Cart
      Invalid Form Data`;
    const reportDir = path.join(__dirname, '../reports');
    await fs.ensureDir(reportDir);
    await fs.writeFile(path.join(reportDir, 'mindmap.mmd'), mockMap);
  }
}

generateMindMap();
