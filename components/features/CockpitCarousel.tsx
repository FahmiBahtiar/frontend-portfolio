'use client';

import { memo } from 'react';
import { motion } from 'motion/react';
import { useState, useEffect } from 'react';
import Image from 'next/image';

interface CarouselItem {
  id: string | number;
  image: string;
}

interface CockpitCarouselProps {
  items: CarouselItem[];
  currentIndex: number;
}

export const CockpitCarousel = memo(function CockpitCarousel({ items, currentIndex }: CockpitCarouselProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(1920);

  useEffect(() => {
    const checkMobile = () => {
      const width = window.innerWidth;
      setIsMobile(width < 768);
      setViewportWidth(width);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <div className="relative w-full h-[30vh] min-h-[200px] max-h-[480px] xl:max-h-[560px] flex items-center justify-center px-4 md:px-8 shrink-0">
      {/* Carousel Container */}
      <div className="relative w-full max-w-[1600px] h-full flex items-center justify-center">
        {items.map((item, itemIndex) => {
          const position = itemIndex - currentIndex;
          const wrappedPosition =
            position > items.length / 2 ? position - items.length :
            position < -items.length / 2 ? position + items.length :
            position;

          const isCenter = wrappedPosition === 0;
          const isAdjacent = Math.abs(wrappedPosition) === 1;
          const isFar = Math.abs(wrappedPosition) === 2;
          const isVisible = isMobile
            ? Math.abs(wrappedPosition) <= 1
            : Math.abs(wrappedPosition) <= 2;

          const baseOffset = Math.min(viewportWidth * 0.18, 340);
          const mobileOffset = Math.min(viewportWidth * 0.1, 160);
          const adjacentOffset = Math.min(viewportWidth * 0.15, 280);
          const farOffset = Math.min(viewportWidth * 0.16, 300);

          let xOffset = wrappedPosition * baseOffset;
          let scale = 1;
          let zIndex = 10;
          let opacity = 1;
          let rotateY = 0;

          if (isCenter) {
            scale = 1;
            zIndex = 30;
            xOffset = 0;
          } else if (isAdjacent) {
            scale = isMobile ? 0.78 : 0.84;
            zIndex = 20;
            rotateY = wrappedPosition * 5;
            xOffset = isMobile ? wrappedPosition * mobileOffset : wrappedPosition * adjacentOffset;
            opacity = isMobile ? 0.55 : 0.75;
          } else if (isFar) {
            scale = 0.74;
            zIndex = 10;
            opacity = 0.45;
            rotateY = wrappedPosition * 7;
            xOffset = wrappedPosition * farOffset;
          } else {
            scale = 0.4;
            opacity = 0;
            zIndex = 0;
          }

          if (!isVisible) {
            return null;
          }

          return (
            <motion.div
              key={item.id}
              className="absolute will-change-transform"
              initial={false}
              animate={{
                x: xOffset,
                scale,
                opacity,
                zIndex,
                rotateY,
              }}
              transition={{
                duration: 0.35,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                perspective: '1000px',
                transformStyle: 'preserve-3d',
              }}
            >
              <div className="relative overflow-hidden rounded-xl">
                <div className={`relative ${
                  isCenter
                    ? 'w-[38vw] max-w-[480px] aspect-video'
                    : 'w-[30vw] max-w-[340px] aspect-video'
                }`}>
                  <div className={`absolute inset-0 pointer-events-none z-10 rounded-xl ${
                    isCenter
                      ? 'border border-[#0c282d]/20 shadow-lg'
                      : 'border border-[#0c282d]/10'
                  }`} />

                  <Image
                    src={item.image}
                    alt={`Mission photo ${itemIndex + 1}`}
                    fill
                    sizes="(max-width: 768px) 240px, (max-width: 1024px) 400px, 580px"
                    className="object-cover rounded-xl"
                    priority={isCenter}
                    quality={isCenter ? 90 : 75}
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
});
