import React from 'react';
import { Redirect } from 'expo-router';
import { HOME_HREF } from '@/contracts/routes';

// Welcome now lives at `/` (app/index.tsx); this keeps old /welcome links and bookmarks working.
export default function WelcomeRedirect(): React.JSX.Element {
  return <Redirect href={HOME_HREF} />;
}
