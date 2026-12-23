'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { CategoryEntry } from '../../lib/categoryThumbs';
import SmartThumbnail from './SmartThumbnail';

export default function CategoryDirectory({
  preExisting = [],
  groupedSections = [],
}: {
  preExisting?: Array<CategoryEntry & { thumb: string }>;
  groupedSections?: Array<{
    title: string;
    items: Array<CategoryEntry & { thumb: string }>;
  }>;
}) {
  const [showAll, setShowAll] = useState(false);

  return (
    <div className="my-4">
      {preExisting.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 mb-4">
          {preExisting.map((cat) => (
            <Link
              prefetch={false}
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="group relative aspect-video w-full rounded-xl overflow-hidden bg-[#12121c] border border-gray-800 hover:border-[#8B5CF6] transition block"
            >
              {cat.thumb && <SmartThumbnail src={cat.thumb} alt={`${cat.name} Videos - IndianSexVideo.tv`} className="scale-[1.12]" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent flex items-end p-2.5 pointer-events-none">
                <span className="text-white group-hover:text-[#8B5CF6] font-black text-xs sm:text-sm leading-tight truncate">
                  {cat.name}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {groupedSections.length > 0 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="px-6 py-2.5 rounded-full bg-[#1a1a1a] hover:bg-[#8B5CF6] text-[#8B5CF6] hover:text-black border border-[#8B5CF6]/60 font-black text-xs sm:text-sm transition cursor-pointer"
          >
            {showAll ? 'Hide Extra Categories ▲' : 'View All Categories ▼'}
          </button>
        </div>
      )}

      {showAll && groupedSections.length > 0 && (
        <div className="mt-5 space-y-8 bg-[#0e0e0e] border border-gray-800/80 rounded-2xl p-4 sm:p-6">
          {groupedSections.map((group) => (
            <div key={group.title}>
              <h3 className="text-base sm:text-xl font-black text-[#8B5CF6] mb-3">
                {group.title}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                {group.items.map((cat) => (
                  <Link
                    prefetch={false}
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    className="group relative aspect-video w-full rounded-xl overflow-hidden bg-[#12121c] border border-gray-800 hover:border-[#8B5CF6] transition block"
                  >
                    {cat.thumb && <SmartThumbnail src={cat.thumb} alt={`${cat.name} Videos - IndianSexVideo.tv`} className="scale-[1.12]" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent flex items-end p-2.5 pointer-events-none">
                      <span className="text-white group-hover:text-[#8B5CF6] font-black text-xs sm:text-sm leading-tight truncate">
                        {cat.name}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
