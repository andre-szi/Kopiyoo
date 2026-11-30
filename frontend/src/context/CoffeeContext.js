'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { API_BASE_URL } from '../utils/api';
import {
  INITIAL_CATEGORIES,
  INITIAL_COFFEES,
  INITIAL_USERS,
  INITIAL_ORDERS,
  INITIAL_REVIEWS
} from '../data/initialData';

const CoffeeContext = createContext(null);

const normalizeBackendOrder = (ord) => {
  if (!ord) return null;
  return {
    ...ord,
    id: ord.orderNumber || ord.id,
    dbId: ord.id,
    orderNumber: ord.orderNumber || ord.id,
    payment: ord.payment || {
      method: ord.paymentMethod || 'QRIS',
      status: ord.paymentStatus || 'Pending',
      transactionId: ord.transactionId || null,
      amount: ord.totalAmount,
      paidAt: ord.paidAt || null
    }
  };
};

export function CoffeeProvider({ children }) {
  // Initialize state with default data or localStorage fallback
  const [currentUser, setCurrentUser] = useState(null); // Start with no user logged in
  const [token, setToken] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [coffees, setCoffees] = useState(INITIAL_COFFEES);
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [wishlist, setWishlist] = useState([]);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [directBuyItem, setDirectBuyItem] = useState(null);

  // UI state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeProductModal, setActiveProductModal] = useState(null);
  const [isOopModalOpen, setIsOopModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Hydrate from localStorage once mounted and validate session with backend
  useEffect(() => {
    let isMounted = true;

    try {
      const savedUser = localStorage.getItem('gayo_user');
      const savedToken = localStorage.getItem('gayo_token') || localStorage.getItem('token');

      if (savedUser) setCurrentUser(JSON.parse(savedUser));
      if (savedToken) setToken(savedToken);

      // Verify token with backend if token exists
      if (savedToken) {
        fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            'Authorization': `Bearer ${savedToken}`
          }
        })
          .then(res => res.json())
          .then(data => {
            if (!isMounted) return;
            if (data.success && data.data) {
              setCurrentUser(data.data);
              localStorage.setItem('gayo_user', JSON.stringify(data.data));
              // Also sync orders from backend when authenticated
              if (data.data.role === 'admin') {
                fetch(`${API_BASE_URL}/orders?limit=100`, {
                  headers: { 'Authorization': `Bearer ${savedToken}` }
                })
                  .then(r => r.json())
                  .then(ordRes => {
                    const rawList = ordRes.data?.items || ordRes.data;
                    if (isMounted && ordRes.success && Array.isArray(rawList)) {
                      const normalized = rawList.map(normalizeBackendOrder);
                      setOrders(normalized);
                      saveToStorage('gayo_orders', normalized);
                    }
                  })
                  .catch(() => {});
              } else if (data.data.role === 'customer') {
                fetch(`${API_BASE_URL}/orders/my-orders`, {
                  headers: { 'Authorization': `Bearer ${savedToken}` }
                })
                  .then(r => r.json())
                  .then(ordRes => {
                    if (isMounted && ordRes.success && Array.isArray(ordRes.data)) {
                      const normalized = ordRes.data.map(normalizeBackendOrder);
                      setOrders(normalized);
                      saveToStorage('gayo_orders', normalized);
                    }
                  })
                  .catch(() => {});
              }
            } else if (data.message && data.message.toLowerCase().includes('token')) {
              // Token expired or invalid, reset credentials
              setCurrentUser(null);
              setToken(null);
              localStorage.removeItem('gayo_user');
              localStorage.removeItem('gayo_token');
              localStorage.removeItem('token');
              localStorage.removeItem('gayo_admin_session');
            }
          })
          .catch(err => {
            console.warn('Backend server not reachable for session verification, fallback to cached state', err);
          })
          .finally(() => {
            if (isMounted) setAuthLoading(false);
          });
      } else {
        setAuthLoading(false);
      }

      const savedCoffees = localStorage.getItem('gayo_coffees');
      if (savedCoffees) setCoffees(JSON.parse(savedCoffees));

      const savedCategories = localStorage.getItem('gayo_categories');
      if (savedCategories) setCategories(JSON.parse(savedCategories));

      const savedCart = localStorage.getItem('gayo_cart');
      if (savedCart) setCart(JSON.parse(savedCart));

      const savedOrders = localStorage.getItem('gayo_orders');
      if (savedOrders) setOrders(JSON.parse(savedOrders));

      const savedReviews = localStorage.getItem('gayo_reviews');
      if (savedReviews) setReviews(JSON.parse(savedReviews));

      const savedWishlist = localStorage.getItem('gayo_wishlist');
      if (savedWishlist) setWishlist(JSON.parse(savedWishlist));

      const savedDirect = typeof window !== 'undefined' ? sessionStorage.getItem('gayo_direct_buy') : null;
      if (savedDirect) setDirectBuyItem(JSON.parse(savedDirect));
    } catch (e) {
      console.warn('LocalStorage not available or corrupted, using defaults', e);
      setAuthLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  // Save changes to localStorage
  const saveToStorage = (key, data) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn(`Failed to save ${key} to localStorage`);
    }
  };

  // Toast notifier
  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  // User / Auth actions
  const switchRole = (targetRole) => {
    if (targetRole === 'admin') {
      showToast('Silakan login sebagai admin melalui halaman login admin', 'error');
      return;
    }
    showToast('Silakan gunakan form login atau daftar akun untuk mengganti akun pengguna.', 'info');
  };

  // Real backend Login
  const login = async (email, password) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        const errorMsg = data.message || 'Email atau password tidak sesuai.';
        showToast(errorMsg, 'error');
        return { success: false, message: errorMsg, errors: data.errors };
      }

      const { user, token: jwtToken } = data.data;
      setCurrentUser(user);
      setToken(jwtToken);
      saveToStorage('gayo_user', user);
      if (typeof window !== 'undefined') {
        localStorage.setItem('gayo_token', jwtToken);
        localStorage.setItem('token', jwtToken);
      }

      if (user.role === 'admin') {
        saveToStorage('gayo_admin_session', {
          loggedIn: true,
          timestamp: Date.now()
        });
        await fetchAllOrders(jwtToken);
      } else {
        await fetchMyOrders(jwtToken);
      }

      showToast(`Selamat datang kembali, ${user.name}!`);
      return { success: true, role: user.role, user, token: jwtToken };
    } catch (err) {
      console.error('Login error:', err);
      const errorMsg = `Gagal terhubung ke server backend (${API_BASE_URL}). Pastikan server backend sedang berjalan.`;
      showToast(errorMsg, 'error');
      return { success: false, message: errorMsg };
    }
  };

  // Real backend Register
  const register = async ({ name, email, password, phone = '', address = '' }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone, address })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        let errorMsg = data.message || 'Registrasi gagal.';
        if (data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
          errorMsg = data.errors.map(e => e.message).join(', ');
        }
        showToast(errorMsg, 'error');
        return { success: false, message: errorMsg, errors: data.errors };
      }

      const { user, token: jwtToken } = data.data;
      setCurrentUser(user);
      setToken(jwtToken);
      saveToStorage('gayo_user', user);
      if (typeof window !== 'undefined') {
        localStorage.setItem('gayo_token', jwtToken);
        localStorage.setItem('token', jwtToken);
      }

      setOrders([]);
      saveToStorage('gayo_orders', []);

      showToast(`Selamat datang, ${user.name}! Akun Anda berhasil terdaftar.`);
      return { success: true, role: user.role, user, token: jwtToken };
    } catch (err) {
      console.error('Register error:', err);
      const errorMsg = `Gagal terhubung ke server backend (${API_BASE_URL}). Pastikan server backend sedang berjalan.`;
      showToast(errorMsg, 'error');
      return { success: false, message: errorMsg };
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setToken(null);
    setOrders(INITIAL_ORDERS);
    try {
      localStorage.removeItem('gayo_user');
      localStorage.removeItem('gayo_token');
      localStorage.removeItem('token');
      localStorage.removeItem('gayo_admin_session');
      localStorage.removeItem('gayo_orders');
    } catch (e) {}
    showToast('Anda telah berhasil keluar akun.', 'info');
  };

  const fetchCurrentUser = async (customToken) => {
    const t = customToken || token || (typeof window !== 'undefined' ? (localStorage.getItem('gayo_token') || localStorage.getItem('token')) : null);
    if (!t) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${t}` }
      });
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setCurrentUser(data.data);
        saveToStorage('gayo_user', data.data);
        return data.data;
      }
      return null;
    } catch (e) {
      console.warn('Failed to fetch current user from backend:', e);
      return currentUser;
    }
  };

  const isAdminAuthenticated = () => {
    if (currentUser?.role === 'admin') return true;
    try {
      const savedUser = localStorage.getItem('gayo_user');
      if (savedUser) {
        const u = JSON.parse(savedUser);
        if (u?.role === 'admin') return true;
      }
    } catch (e) {}
    return false;
  };

  // Cart actions
  const addToCart = (coffee, grindSize = 'Biji Utuh', weight = 200, quantity = 1) => {
    // Calculate price multiplier for weight
    let priceMultiplier = 1;
    if (weight === 500) priceMultiplier = 2.35;
    if (weight === 1000) priceMultiplier = 4.4;
    const finalPrice = Math.round(coffee.price * priceMultiplier);

    const existingIndex = cart.findIndex(
      item => item.coffeeId === coffee.id && item.grindSize === grindSize && item.weight === weight
    );

    let updatedCart;
    if (existingIndex > -1) {
      updatedCart = [...cart];
      updatedCart[existingIndex].quantity += quantity;
    } else {
      const newItem = {
        id: `cart_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        coffeeId: coffee.id,
        coffee: {
          id: coffee.id,
          name: coffee.name,
          image: coffee.image,
          origin: coffee.origin,
          process: coffee.process,
          roast: coffee.roast
        },
        grindSize,
        weight,
        quantity,
        price: finalPrice
      };
      updatedCart = [...cart, newItem];
    }

    setCart(updatedCart);
    saveToStorage('gayo_cart', updatedCart);
    showToast(`Berhasil menambahkan ${coffee.name} (${grindSize}, ${weight}g) ke keranjang!`);
  };

  const updateCartQuantity = (cartItemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    const updated = cart.map(item =>
      item.id === cartItemId ? { ...item, quantity: newQuantity } : item
    );
    setCart(updated);
    saveToStorage('gayo_cart', updated);
  };

  const removeFromCart = (cartItemId) => {
    const updated = cart.filter(item => item.id !== cartItemId);
    setCart(updated);
    saveToStorage('gayo_cart', updated);
    showToast('Produk dihapus dari keranjang.', 'info');
  };

  const clearCart = () => {
    setCart([]);
    saveToStorage('gayo_cart', []);
  };

  const applyCouponCode = (code) => {
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode === 'GAYO10') {
      setAppliedCoupon({ code: 'GAYO10', discountPercent: 10, label: 'Diskon 10% Member Gayo' });
      showToast('Kupon GAYO10 berhasil dipasang! (Diskon 10%)');
      return true;
    } else if (cleanCode === 'GAYOPREMIUM') {
      setAppliedCoupon({ code: 'GAYOPREMIUM', discountPercent: 15, label: 'Diskon 15% Member Spesial' });
      showToast('Kupon GAYOPREMIUM berhasil dipasang! (Diskon 15%)');
      return true;
    } else {
      showToast('Kode kupon tidak valid. Coba: GAYO10 atau GAYOPREMIUM', 'error');
      return false;
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    showToast('Kupon diskon dihapus.', 'info');
  };

  // Cart Calculations
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartDiscount = appliedCoupon ? Math.round(cartSubtotal * (appliedCoupon.discountPercent / 100)) : 0;
  const cartTotal = Math.max(0, cartSubtotal - cartDiscount);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Direct Buy / Beli Sekarang Actions (Terpisah dari Keranjang Utama)
  const setDirectPurchase = (item) => {
    setDirectBuyItem(item);
    if (typeof window !== 'undefined') {
      try {
        if (item) {
          sessionStorage.setItem('gayo_direct_buy', JSON.stringify(item));
        } else {
          sessionStorage.removeItem('gayo_direct_buy');
        }
      } catch (e) {}
    }
  };

  // Order Actions
  const fetchMyOrders = async (customToken) => {
    const authToken = customToken || token || (typeof window !== 'undefined' ? (localStorage.getItem('gayo_token') || localStorage.getItem('token')) : null);
    if (!authToken) return orders;
    try {
      const res = await fetch(`${API_BASE_URL}/orders/my-orders`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        const normalized = data.data.map(normalizeBackendOrder);
        setOrders(normalized);
        saveToStorage('gayo_orders', normalized);
        return normalized;
      }
    } catch (e) {
      console.warn('Failed to fetch orders from backend:', e);
    }
    return orders;
  };

  const fetchAllOrders = async (customToken) => {
    const authToken = customToken || token || (typeof window !== 'undefined' ? (localStorage.getItem('gayo_token') || localStorage.getItem('token')) : null);
    if (!authToken) return orders;
    try {
      const res = await fetch(`${API_BASE_URL}/orders?limit=100`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      const rawList = data.data?.items || data.data;
      if (res.ok && data.success && Array.isArray(rawList)) {
        const normalized = rawList.map(normalizeBackendOrder);
        setOrders(normalized);
        saveToStorage('gayo_orders', normalized);
        return normalized;
      }
    } catch (e) {
      console.warn('Failed to fetch all orders for admin:', e);
    }
    return orders;
  };

  const createOrder = async ({
    shippingAddress,
    customerName,
    customerPhone,
    courier = 'JNE Reguler',
    shippingCost = 18000,
    paymentMethod = 'QRIS',
    items = null,
    isDirect = false,
    discountAmount = 0,
    totalAmount = null
  }) => {
    const orderItems = items || (isDirect && directBuyItem ? [directBuyItem] : cart);

    if (!orderItems || orderItems.length === 0) {
      showToast('Tidak ada item untuk dipesan!', 'error');
      return null;
    }

    const itemsSubtotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const computedFinalAmount = typeof totalAmount === 'number'
      ? totalAmount
      : Math.max(0, itemsSubtotal - discountAmount + shippingCost);

    const authToken = token || (typeof window !== 'undefined' ? (localStorage.getItem('gayo_token') || localStorage.getItem('token')) : null);

    let createdOrder = null;

    if (authToken) {
      try {
        const res = await fetch(`${API_BASE_URL}/orders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
          },
          body: JSON.stringify({
            shippingAddress: shippingAddress || currentUser?.address || 'Takengon, Aceh Tengah',
            customerName: customerName || currentUser?.name,
            customerPhone: customerPhone || currentUser?.phone,
            courier,
            shippingCost,
            paymentMethod,
            discountAmount,
            totalAmount: computedFinalAmount,
            items: orderItems.map(item => ({
              coffeeId: item.coffeeId,
              name: item.coffee?.name || item.name,
              grindSize: item.grindSize || 'Biji Utuh',
              weight: item.weight || 200,
              quantity: item.quantity,
              price: item.price,
              image: item.coffee?.image || item.image || null
            }))
          })
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          showToast(data.message || 'Gagal membuat pesanan di server.', 'error');
          return null;
        }
        createdOrder = normalizeBackendOrder(data.data);
      } catch (err) {
        console.warn('Backend order creation unreachable, falling back to local order:', err);
      }
    }

    if (!createdOrder) {
      const orderId = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
      createdOrder = {
        id: orderId,
        orderNumber: orderId,
        userId: currentUser?.id || 'guest',
        customerName: customerName || currentUser?.name || 'Pelanggan Kopi Gayo',
        customerEmail: currentUser?.email || 'customer@kopigayo.id',
        customerPhone: customerPhone || currentUser?.phone || '0812-3456-7890',
        shippingAddress: shippingAddress || currentUser?.address || 'Takengon, Aceh Tengah',
        courier,
        shippingCost,
        items: orderItems.map(item => ({
          coffeeId: item.coffeeId,
          name: item.coffee?.name || item.name,
          grindSize: item.grindSize,
          weight: item.weight,
          quantity: item.quantity,
          price: item.price,
          image: item.coffee?.image || item.image
        })),
        payment: {
          method: paymentMethod,
          status: 'Pending',
          transactionId: `TRX-${Date.now().toString().slice(-8)}`,
          amount: computedFinalAmount,
          paidAt: null
        },
        status: 'Menunggu Pembayaran',
        trackingNumber: `GAYO-${courier.split(' ')[0]}-${Math.floor(10000000 + Math.random() * 90000000)}`,
        totalAmount: computedFinalAmount,
        createdAt: new Date().toISOString()
      };
    }

    // Deduct stocks only for ordered items
    const updatedCoffees = coffees.map(c => {
      const matchItem = orderItems.find(ci => ci.coffeeId === c.id);
      if (matchItem) {
        return { ...c, stock: Math.max(0, c.stock - matchItem.quantity) };
      }
      return c;
    });
    setCoffees(updatedCoffees);
    saveToStorage('gayo_coffees', updatedCoffees);

    // Save order
    const updatedOrders = [createdOrder, ...orders];
    setOrders(updatedOrders);
    saveToStorage('gayo_orders', updatedOrders);

    // Clear direct buy if this was a direct purchase, otherwise clear cart
    if (isDirect || items) {
      setDirectPurchase(null);
    } else {
      clearCart();
    }
    setAppliedCoupon(null);
    showToast(`Pesanan #${createdOrder.id} berhasil dibuat! Segera lakukan pembayaran.`);
    return createdOrder;
  };

  const updateOrderPaymentInfo = (orderId, paymentUpdates) => {
    const updated = orders.map(ord => {
      if (ord.id === orderId || ord.dbId === orderId || ord.orderNumber === orderId) {
        const nextStatus = paymentUpdates.status || ord.status;
        const nextPaymentStatus = paymentUpdates.paymentStatus || ord.payment?.status || 'Pending';
        const nextPaidAt = paymentUpdates.paidAt || ord.payment?.paidAt || null;
        const nextMethod = paymentUpdates.paymentMethod || ord.payment?.method || ord.paymentMethod;
        return {
          ...ord,
          status: nextStatus,
          snapToken: paymentUpdates.snapToken ?? ord.snapToken,
          snapRedirectUrl: paymentUpdates.snapRedirectUrl ?? ord.snapRedirectUrl,
          qrImageUrl: paymentUpdates.qrImageUrl ?? ord.qrImageUrl,
          transactionId: paymentUpdates.transactionId ?? ord.transactionId,
          paymentMethod: nextMethod,
          paymentStatus: nextPaymentStatus,
          paidAt: nextPaidAt,
          payment: {
            ...ord.payment,
            method: nextMethod,
            status: nextPaymentStatus,
            paidAt: nextPaidAt,
            transactionId: paymentUpdates.transactionId ?? ord.payment?.transactionId
          }
        };
      }
      return ord;
    });
    setOrders(updated);
    saveToStorage('gayo_orders', updated);
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    const targetOrder = orders.find(ord => ord.id === orderId || ord.dbId === orderId || ord.orderNumber === orderId);
    const authToken = token || (typeof window !== 'undefined' ? (localStorage.getItem('gayo_token') || localStorage.getItem('token')) : null);

    if (authToken && targetOrder) {
      try {
        await fetch(`${API_BASE_URL}/orders/${targetOrder.dbId || targetOrder.id}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
          },
          body: JSON.stringify({ status: newStatus })
        });
      } catch (e) {
        console.warn('Backend updateOrderStatus failed, updating local state', e);
      }
    }

    const updated = orders.map(ord => {
      if (ord.id === orderId || ord.dbId === orderId || ord.orderNumber === orderId) {
        let paymentStatus = ord.payment?.status || ord.paymentStatus || 'Pending';
        let paidAt = ord.payment?.paidAt || ord.paidAt || null;
        if (newStatus !== 'Menunggu Pembayaran' && paymentStatus === 'Pending') {
          paymentStatus = 'Paid';
          paidAt = new Date().toISOString();
        }
        return {
          ...ord,
          status: newStatus,
          paymentStatus,
          paidAt,
          payment: { ...ord.payment, status: paymentStatus, paidAt }
        };
      }
      return ord;
    });

    setOrders(updated);
    saveToStorage('gayo_orders', updated);
    showToast(`Status Pesanan #${orderId} diubah menjadi: ${newStatus}`);
  };

  const payOrder = async (orderId) => {
    const targetOrder = orders.find(ord => ord.id === orderId || ord.dbId === orderId);
    const authToken = token || (typeof window !== 'undefined' ? (localStorage.getItem('gayo_token') || localStorage.getItem('token')) : null);

    if (authToken && targetOrder?.dbId) {
      try {
        await fetch(`${API_BASE_URL}/orders/${targetOrder.dbId}/pay`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${authToken}` }
        });
      } catch (e) {
        console.warn('Backend payOrder request failed, updating local state', e);
      }
    }

    const updated = orders.map(ord => {
      if (ord.id === orderId || ord.dbId === orderId) {
        return {
          ...ord,
          status: 'Dikonfirmasi',
          paymentStatus: 'Paid',
          payment: {
            ...ord.payment,
            status: 'Paid',
            paidAt: new Date().toISOString()
          }
        };
      }
      return ord;
    });
    setOrders(updated);
    saveToStorage('gayo_orders', updated);
    showToast(`Pembayaran Pesanan #${orderId} berhasil dikonfirmasi!`, 'success');
  };

  const completeOrder = (orderId) => {
    updateOrderStatus(orderId, 'Selesai');
    showToast(`Terima kasih! Pesanan #${orderId} telah selesai.`);
  };

  const cancelOrder = async (orderId) => {
    const targetOrder = orders.find(ord => ord.id === orderId || ord.dbId === orderId || ord.orderNumber === orderId);
    const authToken = token || (typeof window !== 'undefined' ? (localStorage.getItem('gayo_token') || localStorage.getItem('token')) : null);

    if (authToken && targetOrder) {
      try {
        const res = await fetch(`${API_BASE_URL}/orders/${targetOrder.dbId || targetOrder.id}/cancel`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          showToast(data.message || 'Gagal membatalkan pesanan.', 'error');
          return false;
        }
      } catch (e) {
        console.warn('Backend cancelOrder request failed, updating local state', e);
      }
    }

    const updated = orders.map(ord => {
      if (ord.id === orderId || ord.dbId === orderId || ord.orderNumber === orderId) {
        return {
          ...ord,
          status: 'Dibatalkan',
          paymentStatus: 'Failed',
          payment: {
            ...ord.payment,
            status: 'Failed'
          }
        };
      }
      return ord;
    });
    setOrders(updated);
    saveToStorage('gayo_orders', updated);

    // Restore local coffee stocks
    if (targetOrder?.items?.length) {
      const restoredCoffees = coffees.map(c => {
        const matched = targetOrder.items.find(it => it.coffeeId === c.id);
        if (matched) {
          return { ...c, stock: c.stock + matched.quantity };
        }
        return c;
      });
      setCoffees(restoredCoffees);
      saveToStorage('gayo_coffees', restoredCoffees);
    }

    showToast(`Pesanan #${orderId} berhasil dibatalkan.`, 'info');
    return true;
  };

  // Product CRUD (Admin)
  const addCoffee = (newCoffeeData) => {
    const id = `gayo-${Date.now().toString().slice(-4)}`;
    const newCoffee = {
      ...newCoffeeData,
      id,
      rating: 5.0,
      reviewCount: 0,
      price: Number(newCoffeeData.price),
      stock: Number(newCoffeeData.stock),
      weight: Number(newCoffeeData.weight || 200),
      flavor: Array.isArray(newCoffeeData.flavor)
        ? newCoffeeData.flavor
        : newCoffeeData.flavor.split(',').map(f => f.trim())
    };
    const updated = [newCoffee, ...coffees];
    setCoffees(updated);
    saveToStorage('gayo_coffees', updated);
    showToast(`Produk kopi "${newCoffee.name}" berhasil ditambahkan!`);
    return newCoffee;
  };

  const updateCoffee = (id, updatedData) => {
    const updated = coffees.map(c => {
      if (c.id === id) {
        return {
          ...c,
          ...updatedData,
          price: Number(updatedData.price || c.price),
          stock: Number(updatedData.stock || c.stock),
          flavor: Array.isArray(updatedData.flavor)
            ? updatedData.flavor
            : updatedData.flavor.split(',').map(f => f.trim())
        };
      }
      return c;
    });
    setCoffees(updated);
    saveToStorage('gayo_coffees', updated);
    showToast('Data produk kopi berhasil diperbarui!');
  };

  const deleteCoffee = (id) => {
    const updated = coffees.filter(c => c.id !== id);
    setCoffees(updated);
    saveToStorage('gayo_coffees', updated);
    showToast('Produk kopi berhasil dihapus dari katalog.', 'info');
  };

  const updateStock = (id, newStock) => {
    const updated = coffees.map(c => c.id === id ? { ...c, stock: Number(newStock) } : c);
    setCoffees(updated);
    saveToStorage('gayo_coffees', updated);
    showToast('Stok berhasil diperbarui!');
  };

  // Category CRUD (Admin)
  const addCategory = (categoryData) => {
    const id = `cat-${Date.now().toString().slice(-4)}`;
    const newCat = { ...categoryData, id };
    const updated = [...categories, newCat];
    setCategories(updated);
    saveToStorage('gayo_categories', updated);
    showToast(`Kategori "${newCat.name}" berhasil dibuat!`);
  };

  const updateCategory = (id, categoryData) => {
    const updated = categories.map(cat => cat.id === id ? { ...cat, ...categoryData } : cat);
    setCategories(updated);
    saveToStorage('gayo_categories', updated);
    showToast('Kategori berhasil diperbarui!');
  };

  const deleteCategory = (id) => {
    const updated = categories.filter(cat => cat.id !== id);
    setCategories(updated);
    saveToStorage('gayo_categories', updated);
    showToast('Kategori berhasil dihapus.', 'info');
  };

  // Reviews
  const addReview = ({ coffeeId, rating, comment }) => {
    const newRev = {
      id: `rev-${Date.now()}`,
      coffeeId,
      userId: currentUser?.id || 'guest',
      userName: currentUser?.name || 'Pelanggan Kopi Gayo',
      rating: Number(rating),
      comment,
      createdAt: new Date().toISOString()
    };
    const updatedReviews = [newRev, ...reviews];
    setReviews(updatedReviews);
    saveToStorage('gayo_reviews', updatedReviews);

    // Update coffee rating
    const coffeeRevs = updatedReviews.filter(r => r.coffeeId === coffeeId);
    const avgRating = (coffeeRevs.reduce((acc, r) => acc + r.rating, 0) / coffeeRevs.length).toFixed(1);
    const updatedCoffees = coffees.map(c => {
      if (c.id === coffeeId) {
        return { ...c, rating: parseFloat(avgRating), reviewCount: coffeeRevs.length };
      }
      return c;
    });
    setCoffees(updatedCoffees);
    saveToStorage('gayo_coffees', updatedCoffees);

    showToast('Terima kasih! Ulasan kopi Anda telah dipublikasikan.');
  };

  // Wishlist
  const toggleWishlist = (coffeeId) => {
    let updated;
    if (wishlist.includes(coffeeId)) {
      updated = wishlist.filter(id => id !== coffeeId);
      showToast('Kopi dihapus dari daftar impian.', 'info');
    } else {
      updated = [...wishlist, coffeeId];
      showToast('Kopi ditambahkan ke daftar impian!', 'success');
    }
    setWishlist(updated);
    saveToStorage('gayo_wishlist', updated);
  };

  return (
    <CoffeeContext.Provider
      value={{
        // Auth & User
        currentUser,
        token,
        authLoading,
        switchRole,
        login,
        register,
        logout,
        fetchCurrentUser,
        isAdminAuthenticated,
        API_BASE_URL,

        // Coffees
        coffees,
        addCoffee,
        updateCoffee,
        deleteCoffee,
        updateStock,

        // Categories
        categories,
        addCategory,
        updateCategory,
        deleteCategory,

        // Cart
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartSubtotal,
        cartDiscount,
        cartTotal,
        cartCount,
        appliedCoupon,
        applyCouponCode,
        removeCoupon,
        directBuyItem,
        setDirectPurchase,

        // Orders
        orders,
        fetchMyOrders,
        fetchAllOrders,
        createOrder,
        updateOrderPaymentInfo,
        updateOrderStatus,
        payOrder,
        completeOrder,
        cancelOrder,

        // Reviews & Wishlist
        reviews,
        addReview,
        wishlist,
        toggleWishlist,

        // UI Helpers
        isCartOpen,
        setIsCartOpen,
        activeProductModal,
        setActiveProductModal,
        isOopModalOpen,
        setIsOopModalOpen,
        toasts,
        showToast
      }}
    >
      {children}
    </CoffeeContext.Provider>
  );
}

export function useCoffee() {
  const context = useContext(CoffeeContext);
  if (!context) {
    throw new Error('useCoffee must be used within a CoffeeProvider');
  }
  return context;
}
