const express = require('express');
const cors = require('cors');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const DB_PATH = path.join(__dirname, 'db.json');

// Initialize DB
const initialData = {
  products: [
    { id: 1, name: 'Quantum Laptop', price: 1299.99, description: 'High-performance laptop with AI chips.', category: 'Electronics', stock: 10, image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&q=80&w=200&h=200' },
    { id: 2, name: 'Neural Headphones', price: 199.50, description: 'Noise-canceling with direct mind-link.', category: 'Electronics', stock: 25, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=200&h=200' },
    { id: 3, name: 'Ether Smartphone', price: 899.00, description: 'The thinnest phone in the universe.', category: 'Electronics', stock: 15, image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&q=80&w=200&h=200' },
    { id: 4, name: 'Prism Watch', price: 299.00, description: 'Holographic display for your wrist.', category: 'Accessories', stock: 50, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=200&h=200' }
  ],
  orders: [],
  users: [
    { email: 'tester@ai.com', password: 'password123', name: 'AI Tester' }
  ]
};

async function initDB() {
  if (!await fs.pathExists(DB_PATH)) {
    await fs.writeJson(DB_PATH, initialData, { spaces: 2 });
  }
}

app.get('/api/products', async (req, res) => {
  const db = await fs.readJson(DB_PATH);
  res.json(db.products);
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const db = await fs.readJson(DB_PATH);
  const user = db.users.find(u => u.email === email && u.password === password);
  
  if (user) {
    res.json({ token: 'mock-jwt-token', user: { name: user.name, email: user.email } });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

app.post('/api/checkout', async (req, res) => {
  const { cart, customer } = req.body;
  
  if (!cart || cart.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  const db = await fs.readJson(DB_PATH);
  const orderId = 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase();
  
  const newOrder = {
    id: orderId,
    customer,
    items: cart,
    total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
    date: new Date().toISOString()
  };

  db.orders.push(newOrder);
  await fs.writeJson(DB_PATH, db, { spaces: 2 });

  res.status(201).json({ message: 'Order created successfully', orderId });
});

initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
