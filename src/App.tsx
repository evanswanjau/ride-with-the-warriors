import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import RequireAuth from './components/auth/RequireAuth';
import { FeatureRoute } from './components/common/FeatureRoute';
import EventGate from './components/common/EventGate';
import AfterRide from './pages/page27/AfterRide';

import ScrollToTop from './utils/ScrollToTop';
import PageTitle from './utils/PageTitle';
import ReferralCapture from './components/ReferralCapture';
import { PageViews } from './analytics';

// Everything except the homepage loads on demand, so visitors only download
// the code (and heavy libraries such as recharts/xlsx/jspdf) for pages they open.
const AboutUs = lazy(() => import('./pages/AboutUs'));
const Circuits = lazy(() => import('./pages/Circuits'));
const ContactUs = lazy(() => import('./pages/ContactUs'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Faqs = lazy(() => import('./pages/Faqs'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const RegisterFlow = lazy(() => import('./register/RegisterFlow'));
const JoinPage = lazy(() => import('./register/JoinPage'));
const PayLinkPage = lazy(() => import('./register/pay/PayLinkPage'));
const UnsubscribePage = lazy(() => import('./pages/UnsubscribePage'));
const RafflePage = lazy(() => import('./pages/RafflePage'));
const NotifyPage = lazy(() => import('./pages/NotifyPage'));
const FeedbackPage = lazy(() => import('./pages/FeedbackPage'));
const PaymentPage = lazy(() => import('./register/pay/PaymentPage'));
const SuccessPage = lazy(() => import('./pages/SuccessPageRoute'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
// Rider portal (/account/*)
const PortalLayout = lazy(() => import('./portal/PortalLayout'));
const HomeScreen = lazy(() => import('./portal/screens/HomeScreen'));
const EntriesScreen = lazy(() => import('./portal/screens/EntriesScreen'));
const EntryScreen = lazy(() => import('./portal/screens/EntryScreen'));
const RidersScreen = lazy(() => import('./portal/screens/RidersScreen'));
const RiderScreen = lazy(() => import('./portal/screens/RiderScreen'));
const TicketsScreen = lazy(() => import('./portal/screens/TicketsScreen'));
const ProfileScreen = lazy(() => import('./portal/screens/ProfileScreen'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const RaffleSuccessPage = lazy(() => import('./pages/RaffleSuccessPage'));
const RafflePaymentPageRoute = lazy(() => import('./pages/RafflePaymentPageRoute'));
const DonatePage = lazy(() => import('./pages/DonatePage'));
const ResultsPage = lazy(() => import('./pages/ResultsPage'));
const RaffleWinnersPage = lazy(() => import('./pages/RaffleWinnersPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
// The Route kit page: development builds only, never in production.
const KitPage = import.meta.env.MODE !== 'production' ? lazy(() => import('./kit/KitPage')) : null;

const RouteFallback = () => <div className="min-h-screen" role="status" aria-label="Loading" />;

// Sends the raffle flow to its first step, keeping the query.
const KeepQuery = ({ to }: { to: string }) => {
  const { search } = useLocation();
  return <Navigate to={{ pathname: to, search }} replace />;
};

// The API needs a logged-in rider for both flows: RequireAuth sends them to log in with a code first.
const RegistrationFlow = ({ military = false }: { military?: boolean }) => (
  <EventGate what="registration">
    <RequireAuth>
      <RegisterFlow military={military} />
    </RequireAuth>
  </EventGate>
);

const RaffleFlow = () => (
  <EventGate what="raffle">
    <RequireAuth>
      <Routes>
        <Route path=":stepId" element={<RafflePage />} />
        <Route path="*" element={<KeepQuery to="1" />} />
      </Routes>
    </RequireAuth>
  </EventGate>
);

const App = () => {
  return (
    <>
      <ScrollToTop />
      <PageTitle />
      <PageViews />
      <ReferralCapture />
      <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<Layout isFullWidth><HomePage /></Layout>} />
        <Route path="/military" element={<Navigate to="/military/register" replace />} />
        <Route path="/about" element={<Layout isFullWidth><AboutUs /></Layout>} />
        <Route path="/circuits" element={<Layout isFullWidth><Circuits /></Layout>} />
        <Route path="/contact" element={<Layout isFullWidth><ContactUs /></Layout>} />
        <Route path="/gallery" element={<Layout isFullWidth><Gallery /></Layout>} />
        <Route path="/faqs" element={<Layout isFullWidth><Faqs /></Layout>} />
        <Route path="/donate" element={<FeatureRoute feature="donate"><DonatePage /></FeatureRoute>} />
        <Route path="/feedback" element={<Layout isFullWidth><FeedbackPage /></Layout>} />
        <Route path="/results" element={<Layout isFullWidth><AfterRide page="results"><ResultsPage /></AfterRide></Layout>} />
        {/* The 2026 highlights page is gone; its link opens the photos */}
        <Route path="/2026" element={<Navigate to="/gallery" replace />} />
        <Route path="/raffle-winners" element={<Layout isFullWidth><AfterRide page="winners"><RaffleWinnersPage /></AfterRide></Layout>} />

        {/* Participant accounts */}
        <Route path="/login" element={<Layout isFullWidth><LoginPage /></Layout>} />
        <Route path="/account" element={<RequireAuth><PortalLayout /></RequireAuth>}>
          <Route index element={<HomeScreen />} />
          <Route path="entries" element={<EntriesScreen />} />
          <Route path="entries/:groupId" element={<EntryScreen />} />
          <Route path="riders" element={<RidersScreen />} />
          <Route path="riders/:riderId" element={<RiderScreen />} />
          <Route path="tickets" element={<TicketsScreen />} />
          <Route path="profile" element={<ProfileScreen />} />
          <Route path="*" element={<Navigate to="/account" replace />} />
        </Route>

        {/* Registration: the form while the server says it is open, otherwise upcoming / closed / finished */}
        <Route path="/register/notify" element={<Layout isFullWidth><NotifyPage /></Layout>} />
        <Route path="/register/*" element={<RegistrationFlow />} />
        <Route path="/military/register/*" element={<RegistrationFlow military />} />
        <Route path="/join/:token" element={<JoinPage />} />

        {/* Payment & Success */}
        <Route path="/payment/:regId" element={<RequireAuth><PaymentPage /></RequireAuth>} />
        <Route path="/success/:regId" element={<RequireAuth><SuccessPage /></RequireAuth>} />
        {/* Pay-later link from an SMS: no login, the link is the key */}
        <Route path="/pay/:token" element={<PayLinkPage />} />
        {/* The unsubscribe link of a news message: no login, the link is the key */}
        <Route path="/unsubscribe/:id" element={<UnsubscribePage />} />

        {/* Old public profile links now live in the participant's account */}
        <Route path="/search" element={<Navigate to="/account" replace />} />
        <Route path="/profile/:id" element={<Navigate to="/account" replace />} />

        {/* Raffle: the ticket form while the server says it is open; payments for existing tickets stay reachable */}
        <Route path="/raffle" element={<KeepQuery to="/raffle/step/1" />} />
        <Route path="/raffle/step/*" element={<RaffleFlow />} />
        <Route path="/raffle/payment/:id" element={<RequireAuth><RafflePaymentPageRoute /></RequireAuth>} />
        <Route path="/raffle/success/:id" element={<RequireAuth><RaffleSuccessPage /></RequireAuth>} />
        <Route path="/raffle/profile/*" element={<Navigate to="/account" replace />} />

        {/* Legal */}
        <Route path="/terms-and-conditions" element={<TermsPage />} />
        <Route path="/privacy-policy" element={<PrivacyPage />} />

        {/* Admin */}
        <Route path="/admin/*" element={<AdminPage />} />

        {KitPage && <Route path="/__kit" element={<KitPage />} />}

        {/* Any other address */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
    </>
  );
};

export default App;

