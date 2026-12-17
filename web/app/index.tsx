import React from 'react';
import { useGlitchStore } from '@/state/store';
import { HomeScreen } from '@/screens/HomeScreen';
import { WelcomeScreen } from '@/screens/WelcomeScreen';

// `/` is the front door: Welcome until this device is onboarded (and again after LOG OUT),
// then Home. No redirect, so the address bar stays at the site root.
export default function IndexRoute(): React.JSX.Element {
  const onboarded = useGlitchStore((s) => s.profile.onboarded);
  return onboarded ? <HomeScreen /> : <WelcomeScreen />;
}
