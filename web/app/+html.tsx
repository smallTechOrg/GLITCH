// Root HTML for the static web export (web only). Sets the title, viewport, v3 background
// grid, pixelated image rendering and the visible 3 px white focus ring (v3 lines 6–7, 133).
import React from 'react';
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';

const GLOBAL_CSS = `
html,body{background-color:#0d0a24;color:#f4f4ff;overflow:hidden;}
body{height:100dvh;-webkit-font-smoothing:none;background-image:linear-gradient(rgba(58,47,132,.16) 1px,transparent 1px),linear-gradient(90deg,rgba(58,47,132,.16) 1px,transparent 1px),radial-gradient(ellipse 80% 75% at 50% 0%,#231a5e 0%,#151038 45%,#0d0a24 100%);background-size:32px 32px,32px 32px,100% 100%;image-rendering:pixelated;}
/* Pixel corners: cut in a step where supported, a 4 px curve elsewhere. */
*{corner-shape:notch;}
#root{background:transparent;height:100dvh;}
/* Scroll areas (NOVA's long replies, the prompt log) get a slim themed scrollbar, not the grey OS one. */
*{scrollbar-width:thin;scrollbar-color:#4cc9ff #07051a;}
[role=button]:focus-visible,[role=link]:focus-visible,[role=switch]:focus-visible,[role=slider]:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible{outline:3px solid #ffffff !important;outline-offset:2px;}
@media (prefers-reduced-motion: reduce){*{animation:none !important;transition:none !important;}}
`;

// Link previews (Open Graph, read by X too). Absolute URLs on the CNAME domain, checked by
// scripts/check-export.mjs; the image is public/og-image.png, made by scripts/og-image.mjs.
const SITE_URL = 'https://glitch.smalltech.in';
const DESCRIPTION = 'GLITCH — an AI literacy adventure. Spot what AI gets wrong and make the call.';
const SHARE_TITLE = 'GLITCH — an AI literacy adventure';
const SHARE_DESCRIPTION = 'Spot what AI gets wrong and make the call.';
const SHARE_IMAGE_ALT = "The GLITCH logo above Zara, Kabir, Ms. D'Souza and Nova the robot, in front of a pixel-art city at night.";

// SDK 58: the document must render the server context's head/body nodes — they carry the
// /_expo/ script + CSS tags the export injects.
export default function Root({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#0d0a24" />
        <meta name="description" content={DESCRIPTION} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="GLITCH" />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:title" content={SHARE_TITLE} />
        <meta property="og:description" content={SHARE_DESCRIPTION} />
        <meta property="og:image" content={`${SITE_URL}/og-image.png`} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={SHARE_IMAGE_ALT} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image:alt" content={SHARE_IMAGE_ALT} />
        <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <title>GLITCH</title>
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: GLOBAL_CSS }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
