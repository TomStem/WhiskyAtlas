import type { Metadata } from 'next';
import { DISTILLERIES, getDistillery } from '../../../src/data/distilleries';
import { DistilleryPage } from '../../../src/views/DistilleryPage';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => DISTILLERIES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = getDistillery((await params).slug);
  return { title: d?.name ?? 'Niet gevonden' };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <DistilleryPage slug={slug} />;
}
