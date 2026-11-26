import { useEffect, useRef, useState } from 'react';

interface LuxuryImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  eager?: boolean;
}

export const LuxuryImage = ({
  src,
  alt,
  className = '',
  style,
  eager = false,
}: LuxuryImageProps) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#2C060D]">
      {/* Warm royal shimmer backdrop while decoding */}
      {!loaded && !errored && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_50%_40%,rgba(198,161,91,0.18),rgba(44,6,13,0.95)_70%)]"
        />
      )}

      {errored ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#2C060D] p-6 text-center">
          <span className="font-display text-2xl tracking-[0.25em] text-[#C6A15B]/70">
            R
          </span>
          <span className="mt-2 font-serif text-xs italic text-[#F5EBDD]/60">
            {alt}
          </span>
        </div>
      ) : (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          style={style}
          className={`${className} transition-opacity duration-500 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};
