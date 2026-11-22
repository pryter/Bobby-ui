// Stand-in for a painting that hasn't started loading yet: its tiny inline
// preview (lib/blurPlaceholders), stretched to fill the frame and blurred.
// Slightly scaled so the blur's soft edge stays outside the frame.
export default function BlurFill({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a 150-byte data URL; nothing to optimize
    <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl" />
  )
}
