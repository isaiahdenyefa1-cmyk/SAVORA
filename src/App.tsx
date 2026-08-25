import React, { useEffect, useState } from 'react';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { CartDrawer } from './components/cart/CartDrawer';
import { AuthModal } from './components/modals/AuthModal';
import { DishDetailModal } from './components/modals/DishDetailModal';
import { SearchModal } from './components/modals/SearchModal';
import { NotificationBanner } from './components/admin/NotificationBanner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { RestaurantProvider } from './context/RestaurantContext';
import { MenuItem, Order } from './types';
import { AboutView } from './views/AboutView';
import { AdminDashboardView } from './views/AdminDashboardView';
import { CheckoutView } from './views/CheckoutView';
import { ContactView } from './views/ContactView';
import { CustomerAccountView } from './views/CustomerAccountView';
import { HomeView } from './views/HomeView';
import { MenuView } from './views/MenuView';
import { OrderConfirmationView } from './views/OrderConfirmationView';
import { OrderTrackingView } from './views/OrderTrackingView';

function MainApp() {
  const { user, isAdmin } = useAuth();
  const [currentView, setCurrentView] = useState<string>('home');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>('signin');
  const [pendingRedirectView, setPendingRedirectView] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<string>('');

  // Scroll to top on view changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentView]);

  // Check URL query parameters for direct order tracking or payment returns
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderParam = params.get('order') || params.get('reference');
    if (orderParam) {
      setTrackingOrderId(orderParam);
      setCurrentView('tracking');
    }
  }, []);

  const handleOpenAuthForView = (targetView?: string, mode: 'signin' | 'signup' = 'signin') => {
    if (targetView) {
      setPendingRedirectView(targetView);
    }
    setAuthInitialMode(mode);
    setIsAuthOpen(true);
  };

  const handleTrackOrder = (orderId: string) => {
    setTrackingOrderId(orderId);
    if (!user) {
      setPendingRedirectView('tracking');
      setAuthInitialMode('signin');
      setIsAuthOpen(true);
    } else {
      setCurrentView('tracking');
    }
  };

  const handleOrderSuccess = (order: Order) => {
    setConfirmedOrder(order);
    setCurrentView('confirmation');
  };

  const handleAuthSuccess = () => {
    if (pendingRedirectView) {
      setCurrentView(pendingRedirectView);
      setPendingRedirectView(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-white flex flex-col selection:bg-amber-500 selection:text-black">
      {/* Top Navbar */}
      <Navbar
        currentView={currentView}
        setCurrentView={(view) => {
          if ((view === 'account' || view === 'admin') && !user) {
            handleOpenAuthForView(view);
          }
          setCurrentView(view);
        }}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenAuth={() => handleOpenAuthForView()}
      />

      {/* Main Dynamic View Content */}
      <main className="flex-1">
        {currentView === 'home' && (
          <HomeView
            setCurrentView={setCurrentView}
            onSelectCategory={(slug) => {
              setSelectedCategorySlug(slug);
              setCurrentView('menu');
            }}
            onSelectDish={(dish) => setSelectedDish(dish)}
          />
        )}

        {currentView === 'menu' && (
          <MenuView
            selectedCategorySlug={selectedCategorySlug}
            setSelectedCategorySlug={setSelectedCategorySlug}
            onSelectDish={(dish) => setSelectedDish(dish)}
          />
        )}

        {currentView === 'checkout' && (
          <CheckoutView
            onBackToMenu={() => setCurrentView('menu')}
            onOrderSuccess={handleOrderSuccess}
            onOpenAuth={(mode) => handleOpenAuthForView('checkout', mode)}
          />
        )}

        {currentView === 'confirmation' && confirmedOrder && (
          <OrderConfirmationView
            order={confirmedOrder}
            onTrackOrder={handleTrackOrder}
            onBackToHome={() => setCurrentView('home')}
          />
        )}

        {currentView === 'tracking' && (
          <OrderTrackingView
            orderId={trackingOrderId || 'SV-2025-8841'}
            onBack={() => setCurrentView('home')}
            onOpenAuth={() => handleOpenAuthForView('tracking')}
          />
        )}

        {currentView === 'account' && (
          <CustomerAccountView
            onTrackOrder={handleTrackOrder}
            onOpenAuth={() => handleOpenAuthForView('account')}
          />
        )}

        {currentView === 'about' && (
          <AboutView onExploreMenu={() => setCurrentView('menu')} />
        )}

        {currentView === 'contact' && <ContactView />}

        {currentView === 'admin' && <AdminDashboardView />}
      </main>

      {/* Slide-out Shopping Cart Drawer */}
      <CartDrawer
        onProceedToCheckout={() => setCurrentView('checkout')}
        onExploreMenu={() => setCurrentView('menu')}
      />

      {/* Modals */}
      <DishDetailModal item={selectedDish} onClose={() => setSelectedDish(null)} />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectDish={(dish) => setSelectedDish(dish)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
        initialMode={authInitialMode}
      />

      {/* Real-time Order Notification Toast */}
      <NotificationBanner onViewOrders={() => setCurrentView(isAdmin ? 'admin' : 'account')} />

      {/* Global Footer */}
      <Footer setCurrentView={setCurrentView} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RestaurantProvider>
        <CartProvider>
          <MainApp />
        </CartProvider>
      </RestaurantProvider>
    </AuthProvider>
  );
}
