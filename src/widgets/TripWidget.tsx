import { Capsule, Gauge, HStack, Image, ProgressView, RoundedRectangle, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  gaugeStyle,
  kerning,
  lineLimit,
  monospacedDigit,
  opacity,
  padding,
  tint,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { SFSymbol } from 'sf-symbols-typescript';

export type TripWidgetProps = {
  /** No upcoming trip: show a prompt instead. */
  empty: boolean;
  name: string;
  /** e.g. "Oct 26 – 29". */
  dates: string;
  /** Destination city, if set. */
  place: string;
  /** Days until departure; 0 = today. */
  days: number;
  packed: number;
  total: number;
  /** Where a tap goes: the trip's checklist, or "plan a trip" when there is none. */
  link: string;
  /**
   * Forecast summary when the trip is within forecast range. Left out (never
   * null) otherwise: props are saved to UserDefaults, which can't hold null.
   */
  weather?: { symbol: string; label: string; hi: number; lo: number };
};

/**
 * Home and Lock Screen widget: countdown, packing progress and the forecast
 * for the next trip. Counts only — item names never leave the app.
 * Runs inside the widget extension — only @expo/ui components, no hooks,
 * and nothing from module scope (colors and helpers live in here).
 */
const TripWidget = (props: TripWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const forest = '#2E3A2F';
  const sand = '#D9C9B2';
  const terracotta = '#C96F4F';
  const cream = '#F8F6EE';
  const family = env.widgetFamily ?? 'systemSmall';
  const pct = props.total > 0 ? props.packed / props.total : 0;
  const ready = props.total > 0 && props.packed === props.total;
  const left = props.total - props.packed;
  const when = props.days > 1 ? `in ${props.days} days` : props.days === 1 ? 'tomorrow' : 'today';
  const weather = props.weather;

  // iOS 17+ paints the background via containerBackground and adds content
  // margins (only reported there). iOS 16 has neither, so fill and pad here.
  const fill = (url: string) =>
    env.widgetContentMargins
      ? [containerBackground(forest, 'widget'), widgetURL(url)]
      : [
          padding({ all: 16 }),
          frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' }),
          background(forest),
          widgetURL(url),
        ];

  /** Small caps label with an SF Symbol in front. */
  const kicker = (symbol: SFSymbol, label: string) => (
    <HStack spacing={5}>
      <Image systemName={symbol} size={10} color={ready ? sand : terracotta} />
      <Text modifiers={[font({ size: 10, weight: 'bold' }), kerning(1.3), foregroundStyle(sand)]}>{label}</Text>
    </HStack>
  );

  /** Big countdown: the number in terracotta, a small caption under it. */
  const countdown = (size: number) => (
    <VStack alignment="leading" spacing={0}>
      <Text modifiers={[font({ size, weight: 'heavy', design: 'rounded' }), monospacedDigit(), foregroundStyle(ready ? sand : terracotta)]}>
        {props.days > 1 ? String(props.days) : props.days === 1 ? 'Tmrw' : 'Today'}
      </Text>
      <Text modifiers={[font({ size: 9, weight: 'bold' }), kerning(1.2), foregroundStyle(sand)]}>
        {props.days > 1 ? 'DAYS TO GO' : 'YOU LEAVE'}
      </Text>
    </VStack>
  );

  /**
   * Packing progress as a ring with the percentage inside. The label is
   * layered on top because iOS 16 drops a Gauge's own label on the home screen.
   */
  const ring = (
    <ZStack>
      <Gauge value={pct} modifiers={[gaugeStyle('circularCapacity'), tint(ready ? sand : terracotta)]} />
      <Text modifiers={[font({ size: 12, weight: 'heavy', design: 'rounded' }), monospacedDigit(), foregroundStyle(cream)]}>
        {ready ? '✓' : `${Math.round(pct * 100)}%`}
      </Text>
    </ZStack>
  );

  /** Thin capsule progress bar of a fixed width. */
  const bar = (width: number) => (
    <ZStack alignment="leading">
      <Capsule modifiers={[foregroundStyle(cream), opacity(0.15), frame({ width, height: 5 })]} />
      {pct > 0 && <Capsule modifiers={[foregroundStyle(ready ? sand : terracotta), frame({ width: Math.max(5, width * pct), height: 5 })]} />}
    </ZStack>
  );

  /** Frosted card behind a group of facts on the medium widget. */
  const card = (content: React.ReactNode) => (
    <ZStack alignment="leading">
      <RoundedRectangle cornerRadius={14} modifiers={[foregroundStyle(cream), opacity(0.08)]} />
      <VStack alignment="leading" spacing={4} modifiers={[padding({ horizontal: 12, vertical: 10 }), frame({ maxWidth: 10000, alignment: 'leading' })]}>
        {content}
      </VStack>
    </ZStack>
  );

  // ── Lock Screen ──────────────────────────────────────────────────────────

  const temp = weather ? ` · ${weather.hi}°` : '';

  if (family === 'accessoryInline') {
    return <Text>{props.empty ? 'No trips planned' : `✈︎ ${props.name} ${when}${temp}`}</Text>;
  }

  if (family === 'accessoryCircular') {
    return (
      <Gauge value={pct} modifiers={[gaugeStyle('circularCapacity'), widgetURL(props.link)]}>
        <VStack spacing={0}>
          <Text modifiers={[font({ size: 18, weight: 'heavy', design: 'rounded' })]}>
            {props.empty ? '–' : ready ? '✓' : String(props.days)}
          </Text>
          {!props.empty && !ready && <Text modifiers={[font({ size: 8, weight: 'bold' })]}>DAYS</Text>}
        </VStack>
      </Gauge>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <HStack spacing={8} modifiers={[widgetURL(props.link)]}>
        <Image systemName={weather ? (weather.symbol as SFSymbol) : 'suitcase.rolling.fill'} size={20} />
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[font({ size: 15, weight: 'bold' }), lineLimit(1)]}>{props.empty ? 'Pack It Up' : props.name}</Text>
          <Text modifiers={[font({ size: 12 }), lineLimit(1)]}>
            {props.empty ? 'No trips planned' : `${ready ? 'Packed' : `${props.packed}/${props.total} packed`} · ${when}${temp}`}
          </Text>
          {!props.empty && <ProgressView value={pct} />}
        </VStack>
      </HStack>
    );
  }

  // ── Home Screen ──────────────────────────────────────────────────────────

  if (props.empty) {
    return (
      <VStack alignment="leading" spacing={4} modifiers={fill(props.link)}>
        <HStack>
          {kicker('sparkles', 'PACK IT UP')}
          <Spacer />
          <Image systemName="plus.circle.fill" size={22} color={terracotta} />
        </HStack>
        <Spacer />
        <Text modifiers={[font({ size: 20, weight: 'heavy' }), foregroundStyle(cream)]}>Where to next?</Text>
        <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(sand)]}>Tap to plan a trip</Text>
      </VStack>
    );
  }

  const header = (size: number) => (
    <VStack alignment="leading" spacing={3}>
      {kicker(ready ? 'checkmark.seal.fill' : 'airplane.departure', ready ? 'READY TO GO' : 'NEXT TRIP')}
      <Text modifiers={[font({ size, weight: 'heavy' }), foregroundStyle(cream), lineLimit(2)]}>{props.name}</Text>
      <Text modifiers={[font({ size: 11, weight: 'medium' }), foregroundStyle(sand), lineLimit(1)]}>
        {props.place && family !== 'systemSmall' ? `${props.dates} · ${props.place}` : props.dates}
      </Text>
    </VStack>
  );

  if (family === 'systemSmall') {
    return (
      <VStack alignment="leading" spacing={0} modifiers={fill(props.link)}>
        <HStack alignment="top">
          {header(17)}
          <Spacer />
          {weather && (
            <VStack spacing={1}>
              <Image systemName={weather.symbol as SFSymbol} size={16} color={sand} />
              <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(cream)]}>{`${weather.hi}°`}</Text>
            </VStack>
          )}
        </HStack>
        <Spacer />
        <HStack alignment="bottom">
          {countdown(34)}
          <Spacer />
          {ring}
        </HStack>
      </VStack>
    );
  }

  // Medium: trip and countdown on the left; weather and packing cards on the right.
  return (
    <HStack spacing={12} modifiers={fill(props.link)}>
      <VStack alignment="leading" spacing={0} modifiers={[frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' })]}>
        {header(20)}
        <Spacer />
        {countdown(38)}
      </VStack>
      <VStack spacing={8} modifiers={[frame({ width: 148 })]}>
        {card(
          weather ? (
            <HStack spacing={10}>
              <Image systemName={weather.symbol as SFSymbol} size={24} color={sand} />
              <VStack alignment="leading" spacing={1}>
                <Text modifiers={[font({ size: 15, weight: 'heavy', design: 'rounded' }), foregroundStyle(cream)]}>
                  {`${weather.hi}° / ${weather.lo}°`}
                </Text>
                <Text modifiers={[font({ size: 11, weight: 'medium' }), foregroundStyle(sand), lineLimit(1)]}>{weather.label}</Text>
              </VStack>
            </HStack>
          ) : (
            <HStack spacing={10}>
              <Image systemName="cloud.sun" size={22} color={sand} />
              <Text modifiers={[font({ size: 11, weight: 'medium' }), foregroundStyle(sand), lineLimit(2)]}>
                {props.place ? 'Forecast opens 2 weeks out' : 'Add a destination for weather'}
              </Text>
            </HStack>
          ),
        )}
        {card(
          <VStack alignment="leading" spacing={6}>
            <HStack spacing={3}>
              <Text modifiers={[font({ size: 15, weight: 'heavy', design: 'rounded' }), monospacedDigit(), foregroundStyle(cream)]}>
                {String(props.packed)}
              </Text>
              <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(sand)]}>
                {ready ? `/ ${props.total} · all packed` : `/ ${props.total} · ${left} left`}
              </Text>
            </HStack>
            {bar(124)}
          </VStack>,
        )}
      </VStack>
    </HStack>
  );
};

export default createWidget<TripWidgetProps>('TripWidget', TripWidget, {
  empty: true,
  name: '',
  dates: '',
  place: '',
  days: 0,
  packed: 0,
  total: 0,
  link: 'packitup://',
});
