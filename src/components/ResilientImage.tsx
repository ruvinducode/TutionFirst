import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { IMAGE_ASSETS } from '../data/catalogDefaults';
import type { CourseImageKey } from '../types/institute';

interface ResilientImageProps {
  imageKey: CourseImageKey;
  alt?: string;
  title?: string;
  className?: string;
}

export function ResilientImage({ imageKey, alt, title, className = '' }: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const asset = IMAGE_ASSETS[imageKey] ?? IMAGE_ASSETS.campus;

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 text-slate-600 p-6 ${className}`}
        role="img"
        aria-label={alt || asset.alt}
      >
        <BookOpen className="w-8 h-8 text-blue-700/70 mb-2" />
        <span className="text-sm font-medium text-slate-800 text-center">
          {title || 'TutionFirst Academic Program'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={asset.src}
      alt={alt || asset.alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
