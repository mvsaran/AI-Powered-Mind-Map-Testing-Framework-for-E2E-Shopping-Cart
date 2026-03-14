import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShoppingCart, Trash2, Plus, Minus, CreditCard, CheckCircle, Package } from 'lucide-react';
import './App.css';

const API_BASE = 'http://localhost:3001/api';

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [checkoutStep, setCheckoutStep] = useState('login'); // login, shop, cart, checkout, success
  const [customer, setCustomer] = useState({ name: '', email: '', address: '' });
  const [orderId, setOrderId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [auth, setAuth] = useState({ email: '', password: '' });
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const fetchProducts = async () => {
    try {
      const res = await axios.get(`${API_BASE}/products`);
      setProducts(res.data);
    } catch (err) {
      console.error('Failed to fetch products', err);
    }
  };

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      setError(null);
      const res = await axios.post(`${API_BASE}/login`, auth);
      setUser(res.data.user);
      setCustomer({ ...customer, name: res.data.user.name, email: res.data.user.email });
      setCheckoutStep('shop');
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      setError(null);
      const res = await axios.post(`${API_BASE}/checkout`, { cart, customer });
      setOrderId(res.data.orderId);
      setCart([]);
      setCheckoutStep('success');
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setCart([]);
    localStorage.removeItem('cart');
    setError(null);
    setCheckoutStep('login');
  };

  if (checkoutStep === 'success') {
    return (
      <div className="container success-container">
        <CheckCircle size={80} color="var(--success)" />
        <h1>Order Confirmed!</h1>
        <p>Thank you for your purchase. Your order ID is <strong>{orderId}</strong></p>
        <button onClick={() => setCheckoutStep('shop')} className="btn-primary">Back to Shop</button>
      </div>
    );
  }

  return (
    <div className="app">
      <nav className="navbar">
        <div className="nav-container">
          <h1 className="logo" onClick={() => setCheckoutStep('shop')}>CyberStore</h1>
          <div className="nav-actions">
            {user && <span className="user-greeting">Hi, {user.name}</span>}
            <button className="cart-badge" onClick={() => setCheckoutStep('cart')} data-cy="cart-button">
              <ShoppingCart size={20} />
              {cart.length > 0 && <span className="badge">{cart.reduce((a, b) => a + b.quantity, 0)}</span>}
            </button>
            {user && <button className="btn-logout" onClick={logout}>Logout</button>}
          </div>
        </div>
      </nav>

      <main className="container">
        {checkoutStep === 'login' && (
          <div className="login-view">
            <h2 className="section-title">Welcome Back</h2>
            {error && <div className="error-message" data-cy="error-message">{error}</div>}
            <form onSubmit={handleLogin} className="login-form">
              <div className="form-group">
                <label>Email (tester@ai.com)</label>
                <input 
                  required 
                  type="email" 
                  value={auth.email} 
                  onChange={e => setAuth({...auth, email: e.target.value})}
                  placeholder="tester@ai.com"
                  data-cy="login-email"
                />
              </div>
              <div className="form-group">
                <label>Password (password123)</label>
                <input 
                  required 
                  type="password" 
                  value={auth.password} 
                  onChange={e => setAuth({...auth, password: e.target.value})}
                  placeholder="••••••••"
                  data-cy="login-password"
                />
              </div>
              <button type="submit" className="btn-primary" disabled={loading} data-cy="login-submit">
                {loading ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>
          </div>
        )}

        {checkoutStep === 'shop' && (
          <div className="shop-view">
            <h2 className="section-title">Latest Innovations</h2>
            <div className="product-grid">
              {products.map(product => (
                <div key={product.id} className="product-card" data-cy={`product-${product.id}`}>
                  <img src={product.image} alt={product.name} className="product-img" />
                  <div className="product-info">
                    <h3>{product.name}</h3>
                    <p className="description">{product.description}</p>
                    <div className="card-footer">
                      <span className="price">${product.price.toFixed(2)}</span>
                      <button 
                        onClick={() => addToCart(product)} 
                        className="btn-add"
                        data-cy={`add-to-cart-${product.id}`}
                      >
                        <Plus size={18} /> Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {checkoutStep === 'cart' && (
          <div className="cart-view">
            <h2>Your Cart</h2>
            {cart.length === 0 ? (
              <div className="empty-cart">
                <Package size={48} />
                <p>Your cart is empty.</p>
                <button onClick={() => setCheckoutStep('shop')} className="btn-primary">Explore Products</button>
              </div>
            ) : (
              <div className="cart-layout">
                <div className="cart-items">
                  {cart.map(item => (
                    <div key={item.id} className="cart-item" data-cy={`cart-item-${item.id}`}>
                      <img src={item.image} alt={item.name} className="cart-item-img" />
                      <div className="item-details">
                        <h4>{item.name}</h4>
                        <p>${item.price.toFixed(2)}</p>
                      </div>
                      <div className="qty-controls">
                        <button onClick={() => updateQuantity(item.id, -1)} data-cy="qty-minus"><Minus size={16} /></button>
                        <span data-cy="qty-value">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, 1)} data-cy="qty-plus"><Plus size={16} /></button>
                      </div>
                      <button onClick={() => removeFromCart(item.id)} className="btn-remove" data-cy={`remove-${item.id}`}>
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="cart-summary">
                  <h3>Summary</h3>
                  <div className="summary-row">
                    <span>Subtotal</span>
                    <span>${cartTotal.toFixed(2)}</span>
                  </div>
                  <div className="summary-row total">
                    <span>Total</span>
                    <span>${cartTotal.toFixed(2)}</span>
                  </div>
                  <button onClick={() => setCheckoutStep('checkout')} className="btn-checkout" data-cy="go-to-checkout">
                    Proceed to Checkout <CreditCard size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {checkoutStep === 'checkout' && (
          <div className="checkout-view">
            <h2>Checkout Details</h2>
            {error && <div className="error-message" data-cy="error-message">{error}</div>}
            <form onSubmit={handleCheckout} className="checkout-form">
              <div className="form-group">
                <label>Full Name</label>
                <input 
                  required 
                  type="text" 
                  value={customer.name} 
                  onChange={e => setCustomer({...customer, name: e.target.value})}
                  placeholder="John Doe"
                  data-cy="input-name"
                />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input 
                  required 
                  type="email" 
                  value={customer.email} 
                  onChange={e => setCustomer({...customer, email: e.target.value})}
                  placeholder="john@example.com"
                  data-cy="input-email"
                />
              </div>
              <div className="form-group">
                <label>Shipping Address</label>
                <textarea 
                  required 
                  value={customer.address} 
                  onChange={e => setCustomer({...customer, address: e.target.value})}
                  placeholder="123 Cyber Lane, Tech City"
                  data-cy="input-address"
                />
              </div>
              <div className="order-review">
                <h3>Order Review ({cart.length} items)</h3>
                <p>Total Charge: ${cartTotal.toFixed(2)}</p>
              </div>
              <div className="form-actions">
                <button type="button" onClick={() => setCheckoutStep('cart')} className="btn-secondary">Back to Cart</button>
                <button type="submit" className="btn-primary" disabled={loading} data-cy="submit-order">
                  {loading ? 'Processing...' : 'Place Order'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
