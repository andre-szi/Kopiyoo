'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coffee,
  ShoppingBag,
  Sparkles,
  Heart,
  Clock,
  ArrowRight,
  ShieldAlert,
  User,
  Tag,
  CheckCircle2,
  TrendingUp,
  Package,
  Truck,
  Copy,
  Check,
  Eye,
  LogOut,
  Mail,
  Phone,
  MapPin
} from 'lucide-react';
import { useCoffee } from '@/context/CoffeeContext';

export default function UserDashboardPage() {
  const router = useRouter();
  const {
    coffees,
    categories,
    currentUser,
    token,
    authLoading,
    logout,
    orders,
    cart,
    cartCount,
    setIsCartOpen,
    setActiveProductModal,
    showToast
  } = useCoffee();

  // Coupon state
  const [copiedCoupon, setCopiedCoupon] = useState(null);

  // Protected route check: if not loading and not logged in, redirect to /auth
  useEffect(() => {
    if (!authLoading) {
      const savedToken = typeof window !== 'undefined'
        ? (localStorage.getItem('gayo_token') || localStorage.getItem('token'))
        : null;
      const savedUser = typeof window !== 'undefined'
        ? localStorage.getItem('gayo_user')
        : null;

      if (!currentUser && !savedToken && !savedUser) {
        router.push('/auth');
      }
    }
  }, [authLoading, currentUser, router]);

  // Dynamic user-specific statistics
  const userOrders = orders.filter(o =>
    currentUser && (
      o.userId === currentUser.id ||
      o.customerEmail === currentUser.email ||
      o.customerName === currentUser.name
    )
  );

  const activeOrders = userOrders.filter(o => o.status !== 'Selesai');
  const completedOrders = userOrders.filter(o => o.status === 'Selesai');
  const totalSpent = userOrders
    .filter(o => o.payment?.status === 'Paid')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  // Dynamic loyalty points: 1 point per Rp100 spent (or 0 for new user)
  const loyaltyPoints = Math.floor(totalSpent / 100);

  const handleCopyCoupon = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCoupon(code);
    showToast(`Kode kupon ${code} berhasil disalin!`);
    setTimeout(() => setCopiedCoupon(null), 2500);
  };

  const handleLogout = () => {
    logout();
    router.push('/auth');
  };

  // Loading state while checking authentication
  if (authLoading && !currentUser) {
    return (
      <div className="container" style={{ minHeight: '65vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            border: '3px solid rgba(245, 158, 11, 0.2)',
            borderTopColor: '#f59e0b',
            animation: 'spin 1s linear infinite'
          }}
        />
        <p style={{ color: '#9ca3af', fontSize: '0.95rem' }}>Memuat data akun Anda...</p>
        <style jsx>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // If not logged in after loading, don't show blank/dummy content (redirect is executing)
  if (!currentUser && !authLoading) {
    return null;
  }

  const isGuest = !currentUser || currentUser.role !== 'customer';

  return (
    <div className="container" style={{ paddingTop: 28, paddingBottom: 80, display: 'flex', flexDirection: 'column', gap: 36 }}>
      {/* Role-Aware Portal Banner */}
      {currentUser?.role === 'admin' ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            padding: '12px 20px',
            borderRadius: 14,
            background: 'linear-gradient(135deg, rgba(159, 18, 57, 0.25) 0%, rgba(127, 29, 29, 0.15) 100%)',
            border: '1.5px solid rgba(225, 29, 72, 0.4)',
            color: '#fda4af',
            fontSize: '0.86rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'linear-gradient(135deg, #9f1239, #be123c)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800
              }}
            >
              🛡️
            </div>
            <div>
              <strong>Pratinjau Admin: Anda sedang melihat Dashboard Pelanggan (User Portal)</strong>
              <span style={{ color: '#fca5a5', marginLeft: 8 }}>
                Ini adalah tampilan yang dilihat oleh pembeli. Untuk kontrol produk &amp; stok, gunakan Dashboard Admin.
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <Link
              href="/admin"
              className="btn btn-primary btn-sm"
              style={{
                padding: '6px 16px',
                fontSize: '0.82rem',
                background: 'linear-gradient(135deg, #be123c, #9f1239)',
                border: '1px solid rgba(244, 63, 94, 0.6)'
              }}
            >
              <ShieldAlert size={14} />
              <span>Kembali ke Dashboard Admin</span>
            </Link>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            padding: '12px 20px',
            borderRadius: 14,
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(30, 23, 17, 0.5) 100%)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            color: '#fef3c7',
            fontSize: '0.86rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: '#f59e0b',
                color: '#120e09',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800
              }}
            >
              👤
            </div>
            <div>
              <strong>Profil Pelanggan</strong>
              <span style={{ color: '#d1c7bc', marginLeft: 8 }}>
                Area profil &amp; akun Anda untuk memantau pesanan aktif, poin loyalitas, serta promo biji kopi Gayo.
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <Link
              href="/marketplace"
              className="btn btn-secondary btn-sm"
              style={{
                padding: '6px 14px',
                fontSize: '0.8rem'
              }}
            >
              <Coffee size={14} color="#f59e0b" />
              <span>Belanja Kopi</span>
            </Link>
          </div>
        </div>
      )}

      {/* Hero Customer Profile & Welcome Card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel"
        style={{
          padding: '30px 32px',
          background: 'linear-gradient(135deg, rgba(30, 23, 17, 0.95) 0%, rgba(18, 14, 11, 0.98) 100%)',
          border: '1.5px solid rgba(245, 158, 11, 0.35)',
          borderRadius: 20,
          boxShadow: '0 12px 36px rgba(0, 0, 0, 0.5)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 24 }}>
          {/* Left: User Info */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 20,
                background: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
                color: '#120e09',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.8rem',
                fontWeight: 800,
                boxShadow: '0 6px 20px rgba(245, 158, 11, 0.4)'
              }}
            >
              {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1 className="font-serif" style={{ fontSize: '1.85rem', color: '#fcf9f2', margin: 0 }}>
                  Selamat Datang, {currentUser?.name || 'Pelanggan'}!
                </h1>
                <span
                  style={{
                    background: 'rgba(245, 158, 11, 0.2)',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    color: '#fbbf24',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    padding: '3px 10px',
                    borderRadius: 20,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <Sparkles size={12} /> {currentUser?.role === 'admin' ? 'Administrator' : 'Customer Terverifikasi'}
                </span>
              </div>
              <p style={{ color: '#d1c7bc', fontSize: '0.92rem', marginTop: 6, marginBottom: 0 }}>
                {currentUser?.email} • Pantau pesanan Anda dan nikmati seduhan biji kopi Gayo kualitas specialty terbaik.
              </p>
            </div>
          </div>

          {/* Right: Quick Action Buttons */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              onClick={() => setIsCartOpen(true)}
              className="btn btn-primary btn-sm"
              style={{ padding: '9px 18px', gap: 8 }}
            >
              <ShoppingBag size={16} />
              <span>Keranjang ({cartCount})</span>
            </button>
            <Link
              href="/orders"
              className="btn btn-secondary btn-sm"
              style={{ padding: '9px 18px', gap: 8 }}
            >
              <Clock size={16} />
              <span>Riwayat Pesanan</span>
            </Link>
            <button
              onClick={handleLogout}
              className="btn btn-secondary btn-sm"
              style={{
                padding: '9px 16px',
                gap: 8,
                color: '#fca5a5',
                borderColor: 'rgba(239, 68, 68, 0.35)',
                background: 'rgba(239, 68, 68, 0.08)'
              }}
            >
              <LogOut size={16} />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* 4 Customer Highlights / Stats */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16,
            marginTop: 28,
            paddingTop: 24,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)'
          }}
        >
          {/* Card 1: Poin Loyalitas */}
          <div
            style={{
              background: 'rgba(245, 158, 11, 0.07)',
              border: '1px solid rgba(245, 158, 11, 0.2)',
              borderRadius: 14,
              padding: '14px 18px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '0.78rem', color: '#9ca3af', fontWeight: 600 }}>Gayo Coffee Poin</span>
              <Sparkles size={16} color="#fbbf24" />
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#fbbf24' }}>
              {loyaltyPoints.toLocaleString('id-ID')} Pts
            </div>
            <div style={{ fontSize: '0.75rem', color: '#d1c7bc', marginTop: 4 }}>
              Setara diskon Rp{loyaltyPoints.toLocaleString('id-ID')}
            </div>
          </div>

          {/* Card 2: Total Belanja */}
          <div
            style={{
              background: 'rgba(34, 197, 94, 0.07)',
              border: '1px solid rgba(34, 197, 94, 0.2)',
              borderRadius: 14,
              padding: '14px 18px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '0.78rem', color: '#9ca3af', fontWeight: 600 }}>Total Belanja</span>
              <TrendingUp size={16} color="#86efac" />
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#86efac' }}>
              Rp{totalSpent.toLocaleString('id-ID')}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#d1c7bc', marginTop: 4 }}>
              {userOrders.length > 0 ? `${completedOrders.length} pesanan selesai` : 'Belum ada transaksi selesai'}
            </div>
          </div>

          {/* Card 3: Pesanan Aktif */}
          <div
            style={{
              background: 'rgba(56, 189, 248, 0.07)',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              borderRadius: 14,
              padding: '14px 18px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '0.78rem', color: '#9ca3af', fontWeight: 600 }}>Pesanan Aktif</span>
              <Package size={16} color="#7dd3fc" />
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#7dd3fc' }}>
              {activeOrders.length} Pesanan
            </div>
            <div style={{ fontSize: '0.75rem', color: '#d1c7bc', marginTop: 4 }}>
              {activeOrders.length > 0 ? 'Sedang dalam pengiriman/proses' : 'Tidak ada pesanan berjalan'}
            </div>
          </div>

          {/* Card 4: Voucher & Kupon Aktif */}
          <div
            style={{
              background: 'rgba(168, 85, 247, 0.07)',
              border: '1px solid rgba(168, 85, 247, 0.2)',
              borderRadius: 14,
              padding: '14px 18px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '0.78rem', color: '#9ca3af', fontWeight: 600 }}>Voucher Promo</span>
              <Sparkles size={16} color="#d8b4fe" />
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#d8b4fe' }}>
              2 Kupon
            </div>
            <div style={{ fontSize: '0.75rem', color: '#d1c7bc', marginTop: 4 }}>
              Diskon siap digunakan
            </div>
          </div>
        </div>
      </motion.div>

      {/* Promos & Coupon Banners for User */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16
        }}
      >
        {/* Voucher 1 */}
        <div
          className="glass-panel"
          style={{
            padding: '18px 20px',
            border: '1px dashed rgba(245, 158, 11, 0.4)',
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(20, 16, 12, 0.6) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'rgba(245, 158, 11, 0.2)',
                color: '#fbbf24',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Tag size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, color: '#fcf9f2', fontSize: '0.95rem' }}>Diskon 10% Pengguna Baru</div>
              <div style={{ fontSize: '0.78rem', color: '#9ca3af' }}>Gunakan kode: <strong style={{ color: '#f59e0b' }}>GAYO10</strong></div>
            </div>
          </div>
          <button
            onClick={() => handleCopyCoupon('GAYO10')}
            className="btn btn-secondary btn-sm"
            style={{ padding: '6px 14px', fontSize: '0.78rem' }}
          >
            {copiedCoupon === 'GAYO10' ? <Check size={14} color="#86efac" /> : <Copy size={14} />}
            <span>{copiedCoupon === 'GAYO10' ? 'Tersalin' : 'Salin'}</span>
          </button>
        </div>

        {/* Voucher 2 */}
        <div
          className="glass-panel"
          style={{
            padding: '18px 20px',
            border: '1px dashed rgba(168, 85, 247, 0.4)',
            background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.08) 0%, rgba(20, 16, 12, 0.6) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'rgba(168, 85, 247, 0.2)',
                color: '#d8b4fe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, color: '#fcf9f2', fontSize: '0.95rem' }}>Diskon 15% Member Spesial</div>
              <div style={{ fontSize: '0.78rem', color: '#9ca3af' }}>Gunakan kode: <strong style={{ color: '#d8b4fe' }}>GAYOPREMIUM</strong></div>
            </div>
          </div>
          <button
            onClick={() => handleCopyCoupon('GAYOPREMIUM')}
            className="btn btn-secondary btn-sm"
            style={{ padding: '6px 14px', fontSize: '0.78rem' }}
          >
            {copiedCoupon === 'GAYOPREMIUM' ? <Check size={14} color="#86efac" /> : <Copy size={14} />}
            <span>{copiedCoupon === 'GAYOPREMIUM' ? 'Tersalin' : 'Salin'}</span>
          </button>
        </div>
      </div>

      {/* ACTIVE ORDERS TRACKER IN USER DASHBOARD */}
      {activeOrders.length > 0 && (
        <div
          className="glass-panel"
          style={{
            padding: '24px 28px',
            border: '1.5px solid rgba(56, 189, 248, 0.35)',
            background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.7) 0%, rgba(18, 14, 11, 0.9) 100%)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(56, 189, 248, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38bdf8' }}>
                <Truck size={18} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fcf9f2', margin: 0 }}>
                  Pelacakan Pesanan Aktif Anda
                </h2>
                <p style={{ fontSize: '0.78rem', color: '#9ca3af', margin: '2px 0 0 0' }}>
                  Pesanan sedang diproses dan dikirim langsung dari Dataran Tinggi Gayo, Aceh
                </p>
              </div>
            </div>

            <Link href="/orders" className="btn btn-secondary btn-sm" style={{ padding: '6px 14px', fontSize: '0.8rem' }}>
              <span>Lihat Detail Semua</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {activeOrders.slice(0, 2).map(order => (
              <div
                key={order.id}
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 14,
                  padding: 16,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 14
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <span style={{ fontWeight: 800, color: '#f59e0b', fontSize: '0.92rem' }}>
                      #{order.id}
                    </span>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 20,
                        background:
                          order.status === 'Dikirim' ? 'rgba(249, 115, 22, 0.2)' :
                          order.status === 'Diproses' ? 'rgba(168, 85, 247, 0.2)' :
                          'rgba(234, 179, 8, 0.2)',
                        color:
                          order.status === 'Dikirim' ? '#fdba74' :
                          order.status === 'Diproses' ? '#d8b4fe' :
                          '#fde047'
                      }}
                    >
                      {order.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#d1c7bc' }}>
                    {order.items?.map(it => `${it.coffee?.name || 'Kopi'} (${it.quantity}x)`).join(', ')}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#9ca3af', marginTop: 4 }}>
                    Kurir: {order.courier} • Total: <strong style={{ color: '#fbbf24' }}>Rp{order.totalAmount?.toLocaleString('id-ID')}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <Link
                    href={`/orders?id=${order.id}`}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                  >
                    <Eye size={14} />
                    <span>Lacak Status</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Action Banner to Marketplace */}
      <div
        className="glass-panel"
        style={{
          padding: '28px 32px',
          borderRadius: 18,
          border: '1px solid rgba(245, 158, 11, 0.25)',
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(20, 16, 12, 0.7) 100%)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 20
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 50,
              height: 50,
              borderRadius: 14,
              background: 'linear-gradient(135deg, #f59e0b, #d97706)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#120e09',
              flexShrink: 0,
              boxShadow: '0 4px 16px rgba(245, 158, 11, 0.35)'
            }}
          >
            <Coffee size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.2rem', color: '#fcf9f2', margin: 0, fontWeight: 700 }}>
              Ingin Menambah Pesanan Kopi?
            </h3>
            <p style={{ color: '#9ca3af', fontSize: '0.85rem', margin: '4px 0 0 0' }}>
              Jelajahi seluruh varian biji kopi spesialti Gayo proses Honey, Wine, Anaerobic, dan Washed di katalog Marketplace.
            </p>
          </div>
        </div>

        <Link
          href="/marketplace"
          className="btn btn-primary"
          style={{ padding: '11px 24px', fontSize: '0.9rem', gap: 8 }}
        >
          <span>Buka Marketplace</span>
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
