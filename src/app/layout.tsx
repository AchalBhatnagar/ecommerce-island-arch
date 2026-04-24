import type { Metadata } from 'next';
import { EventDelegationInit } from '@/components/EventDelegationInit';
import './globals.css';

export const metadata: Metadata = {
  title: 'RIMSS — YCompany',
  description: 'YCompany Retail Inventory Management'
};

const PLUGIN_SERVER = process.env.PLUGIN_SERVER_URL ?? 'http://localhost:3002';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          type="importmap"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              imports: {
                'latest-offers': `${PLUGIN_SERVER}/plugins/latest-offers.js`
              }
            })
          }}
        />
        {/* modulepreload — eliminates fetch waterfall for above-fold plugin (100ms INP strategy) */}
        <link rel="modulepreload" href={`${PLUGIN_SERVER}/plugins/latest-offers.js`} />
      </head>
      <body>
        <EventDelegationInit />
        {children}
      </body>
    </html>
  );
}
