import { HStack, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { activityBackgroundTint, font, foregroundStyle, lineLimit, padding, tint } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

export type DepartureProps = {
  name: string;
  /** How many last-minute items are still to pack. Never their names — the Lock Screen is visible to anyone. */
  left: number;
  packed: number;
  total: number;
};

/**
 * Lock Screen / Dynamic Island card on departure day: what's still to grab.
 * Runs in the widget extension — @expo/ui only, no module-scope values.
 */
const DepartureActivity = (props: DepartureProps, _env: LiveActivityEnvironment) => {
  'widget';
  const forest = '#2E3A2F';
  const sand = '#D9C9B2';
  const terracotta = '#C96F4F';
  const cream = '#F8F6EE';
  const left = props.left;
  const pct = props.total > 0 ? props.packed / props.total : 0;

  return {
    banner: (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ all: 16 }), activityBackgroundTint(forest)]}>
        <HStack>
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(sand)]}>LEAVING TODAY</Text>
          <Spacer />
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(terracotta)]}>
            {left === 0 ? 'All set ✓' : `${left} to grab`}
          </Text>
        </HStack>
        <Text modifiers={[font({ size: 20, weight: 'heavy' }), foregroundStyle(cream), lineLimit(1)]}>{props.name}</Text>
        <Text modifiers={[font({ size: 14 }), foregroundStyle(cream)]}>
          {left === 0 ? 'Everything is packed. Have a great trip!' : `Don’t forget your last-minute ${left === 1 ? 'item' : 'items'}.`}
        </Text>
        <ProgressView value={pct} modifiers={[tint(terracotta)]} />
      </VStack>
    ),
    compactLeading: <Text modifiers={[foregroundStyle(terracotta)]}>🧳</Text>,
    compactTrailing: <Text modifiers={[font({ size: 13, weight: 'semibold' })]}>{left === 0 ? '✓' : `${left} left`}</Text>,
    minimal: <Text>{left === 0 ? '✓' : String(left)}</Text>,
    expandedLeading: <Text modifiers={[font({ size: 15, weight: 'bold' }), lineLimit(1)]}>{props.name}</Text>,
    expandedTrailing: <Text modifiers={[foregroundStyle(terracotta)]}>{left === 0 ? 'All set' : `${left} to grab`}</Text>,
    expandedBottom: (
      <Text modifiers={[font({ size: 14 }), lineLimit(2)]}>
        {left === 0 ? 'Everything is packed. Have a great trip!' : `${left} last-minute ${left === 1 ? 'item' : 'items'} to grab`}
      </Text>
    ),
  };
};

export default createLiveActivity<DepartureProps>('DepartureActivity', DepartureActivity);
