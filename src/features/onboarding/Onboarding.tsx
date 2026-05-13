import { Routes, Route, Navigate } from 'react-router-dom';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { StrugglesScreen } from './screens/StrugglesScreen';
import { PrivacyScreen } from './screens/PrivacyScreen';

export function Onboarding() {
  return (
    <div className="min-h-screen max-w-md mx-auto px-6 py-8 flex flex-col">
      <Routes>
        <Route index element={<WelcomeScreen />} />
        <Route path="struggles" element={<StrugglesScreen />} />
        <Route path="privacy" element={<PrivacyScreen />} />
        <Route path="*" element={<Navigate to="." replace />} />
      </Routes>
    </div>
  );
}
