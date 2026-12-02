import { useTheme } from '@/app/providers/ThemeProvider';
import { cn } from '@/lib/utils';

/**
 * Renders the official SYNERGIA brand mark or full wordmark lockup derived directly
 * from the attached logo artwork, adapting cleanly between light and dark surfaces.
 * @param {{
 *   variant?: 'lockup' | 'mark',
 *   tone?: 'auto' | 'light' | 'dark',
 *   className?: string,
 *   height?: number
 * }} props
 */
export function SynergiaLogo({ variant = 'lockup', tone = 'auto', className, height = 28 }) {
  const { theme } = useTheme();
  const isDarkSurface = tone === 'dark' || (tone === 'auto' && theme === 'dark');

  const src =
    variant === 'mark'
      ? isDarkSurface
        ? '/brand/synergia-mark-dark.png'
        : '/brand/synergia-mark-light.png'
      : isDarkSurface
        ? '/brand/synergia-lockup-dark.png'
        : '/brand/synergia-lockup-light.png';

  return (
    <img
      src={src}
      alt="SYNERGIA"
      style={{ height: `${height}px` }}
      className={cn('w-auto select-none object-contain', className)}
      draggable={false}
    />
  );
}
