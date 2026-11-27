import { Card } from '@/components/ui/card';

export interface HowItWorksCardProps {
  title: string;
  steps: { title: string; body: string }[];
}

/** "How a task works" (mockup .howto): numbered steps, three across from tablet width. */
export function HowItWorksCard({ title, steps }: HowItWorksCardProps) {
  return (
    <Card title={title}>
      <ol className="m-0 grid list-none gap-3 p-0 @desk:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-2.5 rounded-inner border border-line-2 bg-sunk p-3">
            <span aria-hidden="true" className="grid h-6.5 w-6.5 flex-none place-items-center rounded-full border-[1.5px] border-primary-line bg-surface text-caption font-bold text-primary">
              {i + 1}
            </span>
            <div>
              <b className="block text-meta">{s.title}</b>
              <span className="mt-0.5 block text-caption text-muted">{s.body}</span>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
