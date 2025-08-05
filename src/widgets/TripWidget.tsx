import { Gauge, HStack, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  gaugeStyle,
  lineLimit,
  padding,
  tint,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type TripWidgetProps = {
  /** No upcoming trip: show a prompt instead. */
  empty: boolean;
  name: string;
  /** Days until departure; 0 = today. */
  days: number;
  packed: number;
  total: number;
  /** A few unpacked items to show on the medium widget. */
  next: string[];
};

/**
 * Home and Lock Screen widget: next trip countdown and packing progress.
 * Runs inside the widget extension — only @expo/ui components, no hooks,
 * and nothing from module scope (colors live inside the function).
 */
const TripWidget = (props: TripWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const forest = '#2E3A2F';
  const sand = '#D9C9B2';
  const terracotta = '#C96F4F';
  const cream = '#F8F6EE';
  const family = env.widgetFamily ?? 'systemSmall';
  const pct = props.total > 0 ? props.packed / props.total : 0;
  const when = props.days > 1 ? `${props.days} days` : props.days === 1 ? 'Tomorrow' : 'Today';
  // iOS 17+ paints the widget background via containerBackground and adds
  // content margins (only reported there). iOS 16 has neither, so fill and
  // pad the view ourselves.
  const fill = (url: string) =>
    env.widgetContentMargins
      ? [containerBackground(forest, 'widget'), widgetURL(url)]
      : [
          padding({ all: 16 }),
          frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' }),
          background(forest),
          widgetURL(url),
        ];

  if (family === 'accessoryInline') {
    return <Text>{props.empty ? 'No trips planned' : `${props.name} · ${when}`}</Text>;
  }

  if (family === 'accessoryCircular') {
    return (
      <Gauge value={pct} modifiers={[gaugeStyle('circularCapacity'), widgetURL('packitup://')]}>
        <Text>{props.empty ? '–' : String(props.days)}</Text>
      </Gauge>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2} modifiers={[widgetURL('packitup://')]}>
        <Text modifiers={[font({ size: 15, weight: 'bold' }), lineLimit(1)]}>
          {props.empty ? 'Pack It Up' : props.name}
        </Text>
        <Text modifiers={[font({ size: 13 })]}>{props.empty ? 'No trips planned' : when}</Text>
        {!props.empty && <ProgressView value={pct} />}
      </VStack>
    );
  }

  if (props.empty) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={fill('packitup://trip/edit')}>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(sand)]}>PACK IT UP</Text>
        <Spacer />
        <Text modifiers={[font({ size: 17, weight: 'heavy' }), foregroundStyle(cream)]}>Where to next?</Text>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(sand)]}>Tap to plan a trip</Text>
      </VStack>
    );
  }

  const header = (
    <VStack alignment="leading" spacing={2}>
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(sand)]}>NEXT TRIP</Text>
      <Text modifiers={[font({ size: 18, weight: 'heavy' }), foregroundStyle(cream), lineLimit(1)]}>{props.name}</Text>
    </VStack>
  );
  const countdown = (
    <VStack alignment="leading" spacing={0}>
      <Text modifiers={[font({ size: props.days > 1 ? 34 : 24, weight: 'heavy' }), foregroundStyle(terracotta)]}>
        {props.days > 1 ? String(props.days) : when}
      </Text>
      {props.days > 1 && <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(sand)]}>DAYS TO GO</Text>}
    </VStack>
  );
  const progress = (
    <VStack alignment="leading" spacing={4}>
      <ProgressView value={pct} modifiers={[tint(pct === 1 ? sand : terracotta)]} />
      <Text modifiers={[font({ size: 11, weight: 'medium' }), foregroundStyle(cream)]}>
        {pct === 1 ? 'All packed ✓' : `${props.packed} of ${props.total} packed`}
      </Text>
    </VStack>
  );

  if (family === 'systemSmall') {
    return (
      <VStack alignment="leading" spacing={6} modifiers={fill('packitup://')}>
        {header}
        <Spacer />
        {countdown}
        {progress}
      </VStack>
    );
  }

  return (
    <HStack spacing={16} modifiers={fill('packitup://')}>
      <VStack alignment="leading" spacing={6} modifiers={[frame({ maxWidth: 10000, alignment: 'leading' })]}>
        {header}
        <Spacer />
        {countdown}
        {progress}
      </VStack>
      <VStack alignment="leading" spacing={6} modifiers={[frame({ maxWidth: 10000, alignment: 'topLeading' }), padding({ top: 2 })]}>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(sand)]}>PACK NEXT</Text>
        {props.next.length === 0 ? (
          <Text modifiers={[font({ size: 13 }), foregroundStyle(cream)]}>Nothing left 🎉</Text>
        ) : (
          props.next.map((item) => (
            <Text key={item} modifiers={[font({ size: 13 }), foregroundStyle(cream), lineLimit(1)]}>
              ○ {item}
            </Text>
          ))
        )}
        <Spacer />
      </VStack>
    </HStack>
  );
};

export default createWidget<TripWidgetProps>('TripWidget', TripWidget, {
  empty: true,
  name: '',
  days: 0,
  packed: 0,
  total: 0,
  next: [],
});
