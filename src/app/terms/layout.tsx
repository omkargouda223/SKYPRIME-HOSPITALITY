import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms & Conditions | Skyprime Hospitality',
  description: 'Terms and conditions governing the use of Skyprime Hospitality airport services.',
};

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
