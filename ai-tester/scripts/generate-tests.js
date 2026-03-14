require('dotenv').config();
const { OpenAI } = require('openai');
const fs = require('fs-extra');
const path = require('path');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function generateTests() {
  const mindmap = await fs.readFile(path.join(__dirname, '../reports/mindmap.mmd'), 'utf8');
  const promptTemplate = await fs.readFile(path.join(__dirname, '../prompts/test-gen-prompt.txt'), 'utf8');
  
  const prompt = promptTemplate.replace('{{mindmap}}', mindmap);
  
  console.log('Generating Cypress tests using OpenAI...');
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
    });

    const content = response.choices[0].message.content;
    let testCode = content;
    const match = content.match(/```(?:javascript|js)?\n?([\s\S]*?)```/);
    if (match) {
        testCode = match[1];
    }
    testCode = testCode.trim();

    const outputPath = path.join(__dirname, '../../cypress/e2e/ai-generated-checkout.cy.js');
    await fs.ensureDir(path.dirname(outputPath));
    await fs.writeFile(outputPath, testCode);

    console.log('Cypress tests generated successfully at cypress/e2e/ai-generated-checkout.cy.js');
  } catch (error) {
    console.error('AI Generation skipped or failed. Using fallback static Cypress test.');
    const staticTest = `
describe('CyberStore AI Generated Tests', () => {
  const login = () => {
    cy.visit('http://localhost:5173');
    cy.get('[data-cy="login-email"]').clear().type('tester@ai.com');
    cy.get('[data-cy="login-password"]').clear().type('password123');
    cy.get('[data-cy="login-submit"]').click();
  };

  it('Auth - Successful Login', () => {
    login();
    cy.contains('Latest Innovations').should('be.visible');
  });

  it('Shop - Add to Cart', () => {
    login();
    cy.get('[data-cy^="add-to-cart"]').first().click();
    cy.get('[data-cy="cart-button"]').click();
    cy.get('[data-cy^="cart-item"]').should('have.length', 1);
  });

  it('Cart - Update Quantity', () => {
    login();
    cy.get('[data-cy^="add-to-cart"]').first().click();
    cy.get('[data-cy="cart-button"]').click();
    cy.get('[data-cy="qty-plus"]').click();
    cy.get('[data-cy="qty-value"]').should('contain', '2');
  });

  it('Checkout - Order Placement', () => {
    login();
    cy.get('[data-cy^="add-to-cart"]').first().click();
    cy.get('[data-cy="cart-button"]').click();
    cy.get('[data-cy="go-to-checkout"]').click();
    
    cy.get('[data-cy="input-name"]').clear().type('John AI');
    cy.get('[data-cy="input-email"]').clear().type('ai@example.com');
    cy.get('[data-cy="input-address"]').clear().type('123 Bot Street');
    
    cy.get('[data-cy="submit-order"]').click();
    cy.contains('Order Confirmed!').should('be.visible');
  });
});`;
    await fs.ensureDir(path.join(__dirname, '../../cypress/e2e'));
    await fs.writeFile(path.join(__dirname, '../../cypress/e2e/ai-generated-checkout.cy.js'), staticTest);
  }
}

generateTests();
