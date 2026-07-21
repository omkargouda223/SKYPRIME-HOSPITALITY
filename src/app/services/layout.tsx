import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Luxury Airport Services | Skyprime Hospitality',
  description: 'Book premium airport meet and greet, limousine transfers, and luxury lounge access worldwide.',
};

export default function ServicesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
