'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  CreditCard,
  Truck,
  ShieldCheck,
  CheckCircle2,
  QrCode,
  Building2,
  Smartphone,
  ArrowRight,
  Clock,
  Coffee,
  RefreshCw,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { useCoffee } from '@/context/CoffeeContext';
import GuestPrompt from '@/components/GuestPrompt';

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    cartTotal,
    cartDiscount,
    currentUser,
    createOrder,
    updateOrderPaymentInfo,
    appliedCoupon,
    directBuyItem,
    showToast,
    API_BASE_URL
  } = useCoffee();

  // Form Fields
  const [recipientName, setRecipientName] = useState(currentUser?.name || '');
  const [recipientPhone, setRecipientPhone] = useState(currentUser?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(currentUser?.address || '');
  const [cityNote, setCityNote] = useState('Aceh Tengah / Pengiriman Domestik Seluruh Indonesia');
  const [notes, setNotes] = useState('');

  // Shipping Courier Selection
  const [selectedCourier, setSelectedCourier] = useState('JNE Reguler');
  const courierOptions = [
    { id: 'JNE Reguler', name: 'JNE Reguler (2-3 Hari)', cost: 18000 },
    { id: 'SiCepat BEST', name: 'SiCepat BEST (1-2 Hari)', cost: 24000 },
    { id: 'J&T Express', name: 'J&T Express (2-4 Hari)', cost: 16000 }
  ];

  // Payment Method Selection (Midtrans Snap supports all options)
  const [paymentMethod, setPaymentMethod] = useState('Midtrans Snap');
  const paymentMethods = [
    {
      id: 'Midtrans Snap',
      name: 'Midtrans Payment Gateway (Semua Metode)',
      desc: 'QRIS, Virtual Account (BCA, Mandiri, BNI, BRI), GoPay, ShopeePay & Minimarket',
      icon: CreditCard
    },
    {
      id: 'QRIS',
      name: 'QRIS (Semua E-Wallet & Mobile Banking)',
      desc: 'Scan instan via BCA, Mandiri, GoPay, OVO, ShopeePay',
      icon: QrCode
    },
    {
      id: 'Virtual Account',
      name: 'Virtual Account Bank (BCA / Mandiri / BNI / BRI)',
      desc: 'Nomor VA otomatis terverifikasi tanpa upload bukti',
      icon: Building2
    },
    {
      id: 'E-Wallet / Minimarket',
      name: 'E-Wallet & Gerai Minimarket (Alfamart / Indomaret)',
      desc: 'Bayar lewat GoPay, ShopeePay, atau kasir minimarket terdekat',
      icon: Smartphone
    }
  ];

  // Processing & Midtrans Snap states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [snapToken, setSnapToken] = useState(null);
  const [snapRedirectUrl, setSnapRedirectUrl] = useState(null);
  const [paymentModalMessage, setPaymentModalMessage] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(false);

  // Protect checkout - only logged in customers
  if (!currentUser || currentUser.role === 'admin') {
    return (
      <GuestPrompt 
        title="Login Customer Diperlukan"
        message="Anda harus login sebagai customer untuk melakukan checkout pembelian kopi"
        showAdminOption={false}
      />
    );
  }

  const paymentBaseUrl = (API_BASE_URL || 'http://localhost:5000/api/v1').replace(/\/v1\/?$/, '');

  const isDirect = Boolean(directBuyItem);
  const checkoutItems = isDirect ? [directBuyItem] : cart;
  const itemsSubtotal = isDirect
    ? (directBuyItem.price * directBuyItem.quantity)
    : cartTotal;

  const selectedCourierObj = courierOptions.find(c => c.id === selectedCourier) || courierOptions[0];
  const shippingCost = checkoutItems.length > 0 ? selectedCourierObj.cost : 0;
  const grandTotal = itemsSubtotal + shippingCost;

  const syncPaymentStatusFromBackend = async (orderObj) => {
    const targetId = orderObj.orderNumber || orderObj.id;
    try {
      const res = await fetch(`${paymentBaseUrl}/payment/status/${encodeURIComponent(targetId)}`);
      const data = await res.json();

      if (res.ok && data.success && data.data) {
        const statusInfo = data.data;
        setCompletedOrder(prev => prev ? {
          ...prev,
          status: statusInfo.status,
          paymentStatus: statusInfo.paymentStatus,
          paymentMethod: statusInfo.paymentMethod || prev.paymentMethod,
          paidAt: statusInfo.paidAt,
          payment: {
            ...prev.payment,
            method: statusInfo.paymentMethod || prev.payment?.method,
            status: statusInfo.paymentStatus,
            paidAt: statusInfo.paidAt
          }
        } : prev);

        updateOrderPaymentInfo(orderObj.id, {
          status: statusInfo.status,
          paymentStatus: statusInfo.paymentStatus,
          paymentMethod: statusInfo.paymentMethod,
          paidAt: statusInfo.paidAt,
          transactionId: statusInfo.transactionId
        });

        return statusInfo;
      }
    } catch (err) {
      console.warn('Status sync error:', err);
    }
    return null;
  };

  const openSnapPopup = (token, orderObj, redirectUrl) => {
    if (typeof window !== 'undefined' && window.snap && typeof window.snap.pay === 'function') {
      window.snap.pay(token, {
        onSuccess: async () => {
          await syncPaymentStatusFromBackend(orderObj);
          setPaymentModalMessage('Pembayaran Berhasil! Pesanan Anda telah dikonfirmasi dan segera diproses.');
          showToast('Pembayaran Berhasil! Mengarahkan ke riwayat pesanan...', 'success');
          setTimeout(() => {
            router.push('/orders');
          }, 1500);
        },
        onPending: async () => {
          await syncPaymentStatusFromBackend(orderObj);
          setPaymentModalMessage('Transaksi dibuat dan menunggu pembayaran. Anda dapat menyelesaikannya lewat Riwayat Pesanan.');
          showToast('Menunggu pembayaran diselesaikan.', 'info');
          setTimeout(() => {
            router.push('/orders');
          }, 1200);
        },
        onError: () => {
          setPaymentModalMessage('Terjadi kesalahan saat memproses pembayaran. Anda dapat mencoba lagi atau melanjutkan dari Riwayat Pesanan.');
          showToast('Pembayaran gagal diproses. Silakan coba lagi.', 'error');
        },
        onClose: () => {
          setPaymentModalMessage('Popup pembayaran ditutup sebelum selesai. Anda dapat melanjutkan pembayaran sekarang atau dari halaman Riwayat Pesanan.');
          showToast('Anda dapat melanjutkan pembayaran dari Riwayat Pesanan.', 'info');
        }
      });
    } else if (redirectUrl) {
      setPaymentModalMessage('Klik tombol "Lanjutkan Pembayaran" atau buka halaman pembayaran Midtrans untuk menyelesaikan transaksi.');
    }
  };

  const handleCheckPaymentStatus = async () => {
    if (!completedOrder) return;
    setCheckingStatus(true);
    const statusInfo = await syncPaymentStatusFromBackend(completedOrder);
    setCheckingStatus(false);

    if (!statusInfo) {
      showToast('Gagal memeriksa status pembayaran.', 'error');
      return;
    }

    if (statusInfo.isPaid || statusInfo.paymentStatus === 'Paid') {
      setPaymentModalMessage('Pembayaran Berhasil! Status pesanan telah diperbarui menjadi Dikonfirmasi.');
      showToast('Pembayaran Berhasil! Pesanan Anda siap diproses.', 'success');
    } else if (statusInfo.paymentStatus === 'Failed') {
      setPaymentModalMessage('Pembayaran dibatalkan atau kedaluwarsa.');
      showToast('Pembayaran dibatalkan atau kedaluwarsa.', 'error');
    } else {
      showToast('Pembayaran masih Menunggu Pembayaran. Silakan selesaikan pembayaran di Midtrans.', 'info');
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (checkoutItems.length === 0) {
      router.push('/marketplace');
      return;
    }

    setIsSubmitting(true);
    setSnapToken(null);
    setSnapRedirectUrl(null);
    setPaymentModalMessage('');

    const fullAddress = `${recipientName} (${recipientPhone}) - ${shippingAddress}. Catatan: ${notes || 'Tidak ada'}`;
    const newOrder = await createOrder({
      shippingAddress: fullAddress,
      customerName: recipientName,
      customerPhone: recipientPhone,
      courier: selectedCourier,
      shippingCost,
      paymentMethod,
      items: checkoutItems,
      isDirect,
      discountAmount: isDirect ? 0 : cartDiscount,
      totalAmount: grandTotal
    });

    if (!newOrder) {
      setIsSubmitting(false);
      return;
    }

    try {
      const paymentRes = await fetch(`${paymentBaseUrl}/payment/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: newOrder.orderNumber || newOrder.id,
          grossAmount: newOrder.totalAmount,
          items: (newOrder.items || checkoutItems).map((it, idx) => ({
            id: it.coffeeId || `ITEM-${idx + 1}`,
            name: it.name || it.coffee?.name || 'Kopi Gayo',
            price: it.price,
            quantity: it.quantity
          })),
          customerDetails: {
            first_name: recipientName || currentUser?.name || 'Pelanggan Kopiyoo',
            email: currentUser?.email || 'customer@kopigayo.id',
            phone: recipientPhone || currentUser?.phone || ''
          }
        })
      });

      const paymentData = await paymentRes.json();
      setIsSubmitting(false);

      if (!paymentRes.ok || !paymentData.success || !paymentData.data?.snapToken) {
        setCompletedOrder(newOrder);
        setPaymentModalMessage(paymentData.message || 'Gagal menyiapkan popup Midtrans Snap. Anda dapat mencoba lagi dari Riwayat Pesanan.');
        showToast(paymentData.message || 'Gagal memulai pembayaran Midtrans.', 'error');
        return;
      }

      const { snapToken: token, redirectUrl } = paymentData.data;
      setSnapToken(token);
      setSnapRedirectUrl(redirectUrl);
      const updatedOrder = { ...newOrder, snapToken: token, snapRedirectUrl: redirectUrl };
      setCompletedOrder(updatedOrder);
      updateOrderPaymentInfo(newOrder.id, { snapToken: token, snapRedirectUrl: redirectUrl });

      openSnapPopup(token, updatedOrder, redirectUrl);
    } catch (err) {
      console.error('Midtrans Snap create error:', err);
      setIsSubmitting(false);
      setCompletedOrder(newOrder);
      setPaymentModalMessage('Gagal menghubungi server pembayaran Midtrans. Anda dapat melanjutkan pembayaran dari Riwayat Pesanan.');
      showToast('Gagal menghubungi server pembayaran Midtrans.', 'error');
    }
  };

  return (
    <div className="container" style={{ paddingTop: 30, paddingBottom: 60 }}>
      {/* Title */}
      <div style={{ marginBottom: 28 }}>
        <h1 className="font-serif" style={{ fontSize: '2.2rem', color: '#fcf9f2', margin: 0 }}>
          Checkout & Pemesanan Kopi
        </h1>
        <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginTop: 4 }}>
          Lengkapi data alamat pengiriman dan pilih metode pembayaran simulasi.
        </p>
      </div>

      {checkoutItems.length === 0 && !completedOrder ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', maxWidth: 450, margin: '40px auto' }}>
          <Coffee size={40} color="#f59e0b" style={{ margin: '0 auto 16px' }} />
          <h3 style={{ color: '#fcf9f2', marginBottom: 8 }}>Tidak Ada Item untuk Dipesan</h3>
          <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: 20 }}>
            Silakan pilih biji kopi di katalog atau masukkan ke keranjang terlebih dahulu.
          </p>
          <button onClick={() => router.push('/marketplace')} className="btn btn-primary btn-sm">
            Kembali ke Marketplace
          </button>
        </div>
      ) : (
        <form onSubmit={handlePlaceOrder} style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32 }} className="checkout-layout">
          {/* Left Form: Address & Payment */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Step 1: Address */}
            <div className="glass-panel" style={{ padding: 24, border: '1px solid rgba(217, 119, 6, 0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, paddingBottom: 12, borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#f59e0b', color: '#120e09', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem' }}>
                  1
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fcf9f2' }}>
                  Alamat Pengiriman
                </h3>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#d1c7bc', display: 'block', marginBottom: 6 }}>
                    Nama Penerima:
                  </label>
                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#d1c7bc', display: 'block', marginBottom: 6 }}>
                    Nomor WhatsApp / Telepon:
                  </label>
                  <input
                    type="text"
                    required
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#d1c7bc', display: 'block', marginBottom: 6 }}>
                  Alamat Lengkap (Jalan, No. Rumah, RT/RW, Kelurahan, Kecamatan, Kota, Kode Pos):
                </label>
                <textarea
                  rows={3}
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#d1c7bc', display: 'block', marginBottom: 6 }}>
                  Catatan untuk Penjual / Roaster (Opsional):
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Jangan lupa packing kardus tebal & bubble wrap"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            {/* Step 2: Shipping Method */}
            <div className="glass-panel" style={{ padding: 24, border: '1px solid rgba(217, 119, 6, 0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, paddingBottom: 12, borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#f59e0b', color: '#120e09', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem' }}>
                  2
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fcf9f2' }}>
                  Pilihan Jasa Ekspedisi / Kurir
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {courierOptions.map(courier => (
                  <label
                    key={courier.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 16px',
                      borderRadius: 12,
                      background: selectedCourier === courier.id ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                      border: selectedCourier === courier.id ? '1px solid #f59e0b' : '1px solid rgba(255, 255, 255, 0.08)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <input
                        type="radio"
                        name="courier"
                        checked={selectedCourier === courier.id}
                        onChange={() => setSelectedCourier(courier.id)}
                        style={{ width: 'auto', accentColor: '#f59e0b' }}
                      />
                      <div>
                        <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#fcf9f2' }}>
                          {courier.name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                          Dikirim langsung dari Roastery Takengon, Aceh
                        </div>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#fbbf24' }}>
                      Rp{courier.cost.toLocaleString('id-ID')}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Step 3: Payment Method */}
            <div className="glass-panel" style={{ padding: 24, border: '1px solid rgba(217, 119, 6, 0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, paddingBottom: 12, borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#f59e0b', color: '#120e09', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem' }}>
                  3
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fcf9f2' }}>
                  Metode Pembayaran
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {paymentMethods.map(method => {
                  const Icon = method.icon;
                  return (
                    <label
                      key={method.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '14px 16px',
                        borderRadius: 12,
                        background: paymentMethod === method.id ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                        border: paymentMethod === method.id ? '1px solid #f59e0b' : '1px solid rgba(255, 255, 255, 0.08)',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === method.id}
                          onChange={() => setPaymentMethod(method.id)}
                          style={{ width: 'auto', accentColor: '#f59e0b' }}
                        />
                        <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(255, 255, 255, 0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b' }}>
                          <Icon size={18} />
                        </div>
                        <div>
                          <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#fcf9f2' }}>
                            {method.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                            {method.desc}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Summary Area */}
          <div>
            <div
              className="glass-panel"
              style={{
                padding: 24,
                position: 'sticky',
                top: 96,
                border: '1px solid rgba(217, 119, 6, 0.25)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: 12 }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fcf9f2', margin: 0 }}>
                  Item yang Dipesan ({checkoutItems.length})
                </h3>
                {isDirect && (
                  <span style={{ fontSize: '0.72rem', padding: '3px 9px', borderRadius: 12, background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', border: '1px solid rgba(245, 158, 11, 0.45)', fontWeight: 700 }}>
                    ⚡ Beli Langsung
                  </span>
                )}
              </div>

              {/* Items List Mini */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 220, overflowY: 'auto', marginBottom: 18, paddingRight: 4 }}>
                {checkoutItems.map(item => (
                  <div key={item.id} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.85rem' }}>
                    <div style={{ position: 'relative', width: 44, height: 44, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                      <Image
                        src={item.coffee?.image || 'https://images.unsplash.com/photo-1587734195503-904fca47e0e9?auto=format&fit=crop&w=100&q=80'}
                        alt={item.coffee?.name}
                        fill
                        style={{ objectFit: 'cover' }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: '#fcf9f2', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.coffee?.name}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>
                        {item.grindSize} • {item.weight}g x {item.quantity}
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, color: '#fbbf24', fontSize: '0.85rem' }}>
                      Rp{(item.price * item.quantity).toLocaleString('id-ID')}
                    </div>
                  </div>
                ))}
              </div>

              {/* Cost Calculation */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: 14, marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9ca3af' }}>
                  <span>Subtotal Kopi</span>
                  <span>Rp{itemsSubtotal.toLocaleString('id-ID')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9ca3af' }}>
                  <span>Ongkos Kirim ({selectedCourier.split(' ')[0]})</span>
                  <span>Rp{shippingCost.toLocaleString('id-ID')}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    color: '#fcf9f2',
                    paddingTop: 10,
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)'
                  }}
                >
                  <span>Total Tagihan</span>
                  <span style={{ color: '#f59e0b' }}>Rp{grandTotal.toLocaleString('id-ID')}</span>
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary"
                style={{ width: '100%', padding: '14px', fontSize: '1rem' }}
              >
                {isSubmitting ? (
                  <span>Memproses Pesanan...</span>
                ) : (
                  <>
                    <span>Buat Pesanan Sekarang</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

              <div style={{ marginTop: 14, textAlign: 'center', fontSize: '0.78rem', color: '#9ca3af' }}>
                Pesanan Anda akan langsung diproses dan disiapkan oleh roastery kami.
              </div>
            </div>
          </div>
        </form>
      )}

      {/* SUCCESS MODAL AFTER PLACING ORDER */}
      {completedOrder && (
        <div className="modal-backdrop" style={{ zIndex: 1200 }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-panel-heavy"
            style={{
              maxWidth: 520,
              width: '100%',
              borderRadius: 24,
              padding: 32,
              textAlign: 'center',
              border: '1px solid rgba(245, 158, 11, 0.4)'
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'rgba(16, 185, 129, 0.15)',
                color: '#10b981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px'
              }}
            >
              <CheckCircle2 size={36} />
            </div>

            <h2 className="font-serif" style={{ fontSize: '1.6rem', color: '#fcf9f2', marginBottom: 8 }}>
              {completedOrder.payment?.status === 'Paid' ? 'Pembayaran Berhasil!' : 'Pesanan Berhasil Dibuat!'}
            </h2>
            <p style={{ color: '#fbbf24', fontSize: '0.95rem', fontWeight: 700, marginBottom: 4 }}>
              ID Pesanan: #{completedOrder.orderNumber || completedOrder.id}
            </p>
            <p style={{ color: '#9ca3af', fontSize: '0.85rem', marginBottom: 20 }}>
              Status Saat Ini:{' '}
              {completedOrder.payment?.status === 'Paid' ? (
                <span className="status-badge status-badge-confirmed">Sudah Dibayar ({completedOrder.status})</span>
              ) : (
                <span className="status-badge status-badge-pending">{completedOrder.status || 'Menunggu Pembayaran'}</span>
              )}
            </p>

            {/* Midtrans Snap Status & Summary Box */}
            <div
              style={{
                background: 'rgba(28, 23, 19, 0.8)',
                borderRadius: 14,
                padding: 18,
                border: '1px solid rgba(217, 119, 6, 0.25)',
                marginBottom: 24,
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: '0.85rem' }}>
                <span style={{ color: '#9ca3af' }}>Metode Pembayaran:</span>
                <span style={{ fontWeight: 700, color: '#fcf9f2' }}>{completedOrder.payment?.method || 'Midtrans Snap'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: '0.85rem' }}>
                <span style={{ color: '#9ca3af' }}>Total Tagihan:</span>
                <span style={{ fontWeight: 800, color: '#f59e0b', fontSize: '1.05rem' }}>
                  Rp{completedOrder.totalAmount.toLocaleString('id-ID')}
                </span>
              </div>

              <div
                style={{
                  marginTop: 12,
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: completedOrder.payment?.status === 'Paid'
                    ? 'rgba(16, 185, 129, 0.12)'
                    : 'rgba(245, 158, 11, 0.1)',
                  border: completedOrder.payment?.status === 'Paid'
                    ? '1px solid rgba(16, 185, 129, 0.35)'
                    : '1px solid rgba(245, 158, 11, 0.3)',
                  color: completedOrder.payment?.status === 'Paid' ? '#6ee7b7' : '#fef3c7',
                  fontSize: '0.84rem',
                  lineHeight: 1.5
                }}
              >
                {paymentModalMessage || (
                  completedOrder.payment?.status === 'Paid'
                    ? 'Pembayaran Anda telah diverifikasi oleh Midtrans. Pesanan siap diproses!'
                    : 'Silakan selesaikan pembayaran melalui jendela Midtrans Snap (QRIS, Virtual Account, E-Wallet, atau Minimarket).'
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {completedOrder.payment?.status !== 'Paid' && (snapToken || snapRedirectUrl) && (
                <button
                  type="button"
                  onClick={() => {
                    if (snapToken && typeof window !== 'undefined' && window.snap) {
                      openSnapPopup(snapToken, completedOrder, snapRedirectUrl);
                    } else if (snapRedirectUrl) {
                      window.open(snapRedirectUrl, '_blank', 'noopener,noreferrer');
                    }
                  }}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  <CreditCard size={16} />
                  <span>Lanjutkan Pembayaran (Midtrans Snap)</span>
                </button>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {completedOrder.payment?.status !== 'Paid' && (
                  <button
                    type="button"
                    onClick={handleCheckPaymentStatus}
                    disabled={checkingStatus}
                    className="btn btn-secondary"
                    style={{ flex: 1, minWidth: 170 }}
                  >
                    <RefreshCw size={16} style={checkingStatus ? { animation: 'spin 1s linear infinite' } : undefined} />
                    <span>{checkingStatus ? 'Mengecek...' : 'Cek Status Pembayaran'}</span>
                  </button>
                )}
                <button
                  onClick={() => router.push('/orders')}
                  className={completedOrder.payment?.status === 'Paid' ? 'btn btn-primary' : 'btn btn-secondary'}
                  style={{ flex: 1, minWidth: 170 }}
                >
                  <span>Riwayat Pesanan</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @media (max-width: 880px) {
          .checkout-layout {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
