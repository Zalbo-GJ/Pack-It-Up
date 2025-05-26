import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useColors } from '@/lib/theme';

const PIECES = 48;

/** Deterministic 0–1 noise, so each burst looks random but rendering stays pure. */
function noise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

type Piece = {
  x: number;
  drift: number;
  delay: number;
  duration: number;
  spin: number;
  color: string;
  w: number;
  h: number;
};

function ConfettiPiece({ piece, height }: { piece: Piece; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(
      piece.delay,
      withTiming(1, { duration: piece.duration, easing: Easing.out(Easing.quad) }),
    );
  }, [piece, t]);

  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
    transform: [
      { translateX: piece.x + piece.drift * t.value },
      { translateY: -40 + (height + 80) * t.value },
      { rotate: `${piece.spin * t.value}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.piece,
        { width: piece.w, height: piece.h, backgroundColor: piece.color, boxShadow: `0px 0px 6px ${piece.color}` },
        style,
      ]}
    />
  );
}

/** A burst of falling confetti in the brand colors. Change `burst` to fire again; 0 shows nothing. */
export function Confetti({ burst }: { burst: number }) {
  const c = useColors();
  const { width, height } = useWindowDimensions();
  const palette = useMemo(() => [c.primary, c.secondary, c.accent], [c]);
  const pieces = useMemo<Piece[]>(
    () =>
      burst === 0
        ? []
        : Array.from({ length: PIECES }, (_, i) => {
            const r = (k: number) => noise(burst * 1000 + i * 7 + k);
            return {
              x: r(1) * width,
              drift: (r(2) - 0.5) * 160,
              delay: r(3) * 300,
              duration: 1800 + r(4) * 1200,
              spin: (r(5) - 0.5) * 900,
              color: palette[i % palette.length],
              w: 5 + r(6) * 5,
              h: 9 + r(7) * 8,
            };
          }),
    [burst, width, palette],
  );

  if (pieces.length === 0) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} key={burst}>
      {pieces.map((p, i) => (
        <ConfettiPiece key={i} piece={p} height={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', top: 0, left: 0, borderRadius: 2 },
});
