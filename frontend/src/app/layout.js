import './globals.css';
import Script from 'next/script';
import { CoffeeProvider } from '@/context/CoffeeContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import Toast from '@/components/Toast';
import ProductDetailModal from '@/components/ProductDetailModal';

export const metadata = {
  title: 'KopiYoo - Highland Specialty Coffee & Pemesanan Online',
  description: 'Sistem Informasi Marketplace dan Pemesanan Kopi Gayo Berbasis Web. Eksplorasi single origin Aceh Tengah, Bener Meriah, proses Wine, Honey, dan Natural.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <CoffeeProvider>
          <Navbar />
          <main style={{ minHeight: 'calc(100vh - var(--nav-height) - 300px)' }}>
            {children}
          </main>
          <Footer />
          <CartDrawer />
          <ProductDetailModal />
          <Toast />
        </CoffeeProvider>
        <Script
          src="https://app.sandbox.midtrans.com/snap/snap.js"
          data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY}
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
