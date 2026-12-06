import { House, Leaf } from 'lucide-react';

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <House size={22} strokeWidth={2.2} />
      <span className="brand-leaf"><Leaf size={11} /></span>
    </span>
  );
}

export default BrandMark;
