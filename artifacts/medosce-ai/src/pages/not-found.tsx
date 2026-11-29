import { Compass } from 'lucide-react';
import { Empty, LinkBtn } from '@/components/kit';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Empty icon={Compass} title="This page does not exist" body="The link may be out of date. Your saved progress is unaffected." action={<LinkBtn href="/" testId="link-notfound-home">Back to dashboard</LinkBtn>} />
    </div>
  );
}
