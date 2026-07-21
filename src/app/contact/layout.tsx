import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Us | Skyprime Hospitality',
  description: 'Get in touch with Skyprime Hospitality for premium airport services and bespoke travel requests.',
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
