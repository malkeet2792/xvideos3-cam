'use client';

interface HubTubePlayerProps {
  id: string;
  title?: string;
  poster?: string;
}

export default function HubTubePlayer({ id, title, poster }: HubTubePlayerProps) {
  const embedSrc = `https://www.eporner.com/embed/${encodeURIComponent(id)}/`;

  return (
    <div className="relative group w-full aspect-video rounded-2xl p-[1px] bg-gradient-to-br from-[#8B5CF6]/45 via-white/10 to-[#C084FC]/30 shadow-[0_12px_40px_rgba(139,92,246,0.22)]">
      <div
        className="relative w-full h-full bg-[#050507] rounded-[15px] overflow-hidden bg-cover bg-center"
        style={poster ? { backgroundImage: `url(${poster})` } : undefined}
      >
        <iframe
          key={`main-embed-${id}`}
          src={embedSrc}
          title={title || 'IndianSexVideo.tv Video Player'}
          className="w-full h-full border-0"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
}
