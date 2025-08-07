import { Box, Column, LinearProgressIndicator, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, height, padding, width } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { TripWidgetProps } from './TripWidget';

/**
 * Slim one-row Android widget (4×1): countdown, trip, weather and packing
 * progress on a single line. Same props as TripWidget — counts only, no item names.
 * Runs in the widget runtime — @expo/ui only, no hooks, nothing from module scope.
 */
const TripStrip = (props: TripWidgetProps, _env: WidgetEnvironment) => {
  'widget';
  const forest = '#2E3A2F';
  const sand = '#D9C9B2';
  const terracotta = '#C96F4F';
  const cream = '#F8F6EE';
  const track = '#56635A';
  const pct = props.total > 0 ? props.packed / props.total : 0;
  const ready = props.total > 0 && props.packed === props.total;
  const weather = props.weather;
  const icons: Record<string, string> = {
    'sun.max.fill': '☀️',
    'cloud.sun.fill': '⛅',
    'cloud.fill': '☁️',
    'cloud.fog.fill': '🌫️',
    'cloud.rain.fill': '🌧️',
    'cloud.snow.fill': '❄️',
    'cloud.bolt.rain.fill': '⛈️',
  };
  const shell = [fillMaxSize(), cornerRadius(22), background(forest), padding(16, 8, 16, 8)];

  if (props.empty) {
    return (
      <Box contentAlignment="centerStart" modifiers={shell}>
        <Row verticalAlignment="center">
          <Text color={terracotta} style={{ fontSize: 18, fontWeight: 'bold' }}>
            ✈
          </Text>
          <Spacer modifiers={[width(10)]} />
          <Text color={cream} style={{ fontSize: 15, fontWeight: 'bold' }}>
            Where to next?
          </Text>
          <Text color={sand} style={{ fontSize: 12 }}>
            {'  ·  Open Pack It Up to plan a trip'}
          </Text>
        </Row>
      </Box>
    );
  }

  const details = weather ? `${props.dates} · ${icons[weather.symbol] ?? '🌤️'} ${weather.hi}°` : props.dates;

  return (
    <Box contentAlignment="centerStart" modifiers={shell}>
      {/* Countdown and trip on the left, kept clear of the progress on the right. */}
      <Row verticalAlignment="center" modifiers={[padding(0, 0, 92, 0)]}>
        <Column horizontalAlignment="center">
          <Text color={ready ? sand : terracotta} style={{ fontSize: props.days > 1 ? 28 : 16, fontWeight: 'bold' }}>
            {props.days > 1 ? String(props.days) : props.days === 1 ? 'Tmrw' : 'Today'}
          </Text>
          {props.days > 1 && (
            <Text color={sand} style={{ fontSize: 8, fontWeight: 'bold' }}>
              DAYS
            </Text>
          )}
        </Column>
        <Spacer modifiers={[width(12)]} />
        <Column>
          <Text color={cream} style={{ fontSize: 15, fontWeight: 'bold' }} maxLines={1}>
            {props.name}
          </Text>
          <Text color={sand} style={{ fontSize: 11 }} maxLines={1}>
            {details}
          </Text>
        </Column>
      </Row>
      <Box contentAlignment="centerEnd" modifiers={[fillMaxSize()]}>
        <Column horizontalAlignment="end">
          <Text color={cream} style={{ fontSize: 13, fontWeight: 'bold' }}>
            {ready ? 'All packed ✓' : `${props.packed} / ${props.total}`}
          </Text>
          <Spacer modifiers={[height(5)]} />
          <LinearProgressIndicator
            progress={pct}
            color={ready ? sand : terracotta}
            trackColor={track}
            modifiers={[width(76), height(4), cornerRadius(2)]}
          />
        </Column>
      </Box>
    </Box>
  );
};

export default createWidget<TripWidgetProps>('TripStrip', TripStrip, {
  empty: true,
  name: '',
  dates: '',
  place: '',
  days: 0,
  packed: 0,
  total: 0,
  link: 'packitup://',
});
