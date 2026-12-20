import './globals.css';
import Providers from '@/components/Providers';

export const metadata = {
  title: 'Gully Cricket Scorer',
  description: 'Real-time Gully Cricket Scorer with Live Rooms',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
