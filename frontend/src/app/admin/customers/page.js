'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Users, Mail, Phone, MapPin, ShoppingBag, RefreshCw, Search, Loader2 } from 'lucide-react';
import { useCoffee } from '@/context/CoffeeContext';

export default function AdminCustomersPage() {
  const { API_BASE_URL, token, showToast } = useCoffee();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const authToken = token || (typeof window !== 'undefined'
        ? (localStorage.getItem('gayo_token') || localStorage.getItem('token'))
        : null);

      const res = await fetch(`${API_BASE_URL}/users/customers`, {
        headers: {
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
        }
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal mengambil data pelanggan dari server.');
      }

      setCustomers(Array.isArray(data.data) ? data.data : []);
    } catch (err) {
      console.error('Fetch customers error:', err);
      setError(err.message || 'Tidak dapat memuat data pelanggan.');
      showToast?.(err.message || 'Gagal memuat data pelanggan.', 'error');
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL, token, showToast]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const filteredCustomers = customers.filter((cust) => {
    const q = search.toLowerCase();
    return (
      cust.name?.toLowerCase().includes(q) ||
      cust.email?.toLowerCase().includes(q) ||
      cust.phone?.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="font-serif" style={{ fontSize: '1.8rem', color: '#fcf9f2', margin: 0 }}>
            Data Pelanggan (Customer)
          </h1>
          <p style={{ color: '#9ca3af', fontSize: '0.88rem', marginTop: 4 }}>
            Daftar seluruh pengguna terdaftar dari database Supabase ({customers.length} pelanggan).
          </p>
        </div>

        <button
          onClick={fetchCustomers}
          disabled={loading}
          className="btn btn-secondary btn-sm"
          style={{ padding: '8px 14px', gap: 6 }}
        >
          <RefreshCw size={14} style={loading ? { animation: 'spin 1s linear infinite' } : undefined} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="glass-panel" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ position: 'relative', width: 320, maxWidth: '100%' }}>
          <Search size={16} color="#9ca3af" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Cari nama, email, atau nomor HP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 38, fontSize: '0.85rem' }}
          />
        </div>
        <div style={{ fontSize: '0.82rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Users size={15} color="#f59e0b" />
          <span>Menampilkan {filteredCustomers.length} pelanggan</span>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: 20, overflowX: 'auto' }}>
        {loading ? (
          <div style={{ padding: '48px 16px', textAlign: 'center', color: '#fbbf24', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <Loader2 size={28} style={{ animation: 'spin 1s linear infinite' }} />
            <span style={{ fontSize: '0.9rem' }}>Memuat data pelanggan dari database...</span>
          </div>
        ) : error ? (
          <div style={{ padding: '36px 16px', textAlign: 'center', color: '#fca5a5', fontSize: '0.9rem' }}>
            {error}
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div style={{ padding: '40px 16px', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' }}>
            Belum ada pelanggan yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)', color: '#9ca3af' }}>
                <th style={{ padding: '12px' }}>Nama Pelanggan</th>
                <th style={{ padding: '12px' }}>Kontak</th>
                <th style={{ padding: '12px' }}>Alamat Pengiriman Utama</th>
                <th style={{ padding: '12px' }}>Total Pesanan</th>
                <th style={{ padding: '12px' }}>Status Akun</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map(cust => (
                <tr key={cust.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0 }}>
                        {cust.name ? cust.name.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: '#fcf9f2' }}>{cust.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>
                          Terdaftar: {cust.createdAt ? new Date(cust.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td style={{ padding: '12px', color: '#d1c7bc' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}>
                      <Mail size={12} color="#f59e0b" /> {cust.email}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', marginTop: 2 }}>
                      <Phone size={12} color="#f59e0b" /> {cust.phone || 'Belum diisi'}
                    </div>
                  </td>

                  <td style={{ padding: '12px', color: '#d1c7bc', maxWidth: 280 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                      <MapPin size={14} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span style={{ fontSize: '0.8rem', lineHeight: 1.4 }}>{cust.address || 'Alamat belum diatur'}</span>
                    </div>
                  </td>

                  <td style={{ padding: '12px', color: '#fcf9f2' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 600 }}>
                      <ShoppingBag size={14} color="#fbbf24" />
                      <span>{cust._count?.orders ?? 0} Pesanan</span>
                    </div>
                  </td>

                  <td style={{ padding: '12px' }}>
                    <span style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: 20, background: 'rgba(34, 197, 94, 0.15)', color: '#86efac', fontWeight: 600 }}>
                      Customer Aktif
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
