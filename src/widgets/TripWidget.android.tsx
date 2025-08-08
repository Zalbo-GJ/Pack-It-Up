import { Box, Column, LinearProgressIndicator, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, padding, paddingAll, width } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { TripWidgetProps } from './TripWidget';

/**
 * Android home screen widget, laid out like the iPhone's medium widget: trip
 * and countdown on the left, a forecast card and a packing card on the right.
 * Counts only — item names never leave the app.
 * Glance only knows boxes, rows, columns, text and progress, and gets no
 * widget size, so the two sides are full-size boxes stacked on each other.
 * Runs in the widget runtime — @expo/ui only, no hooks, nothing from module scope.
 */
const TripWidget = (props: TripWidgetProps, _env: WidgetEnvironment) => {
  'widget';
  const forest = '#2E3A2F';
  const sand = '#D9C9B2';
  const terracotta = '#C96F4F';
  const cream = '#F8F6EE';
  // Cream at ~8% over forest: the iPhone's frosted card, pre-mixed since Glance has no opacity.
  const frost = '#3E493E';
  const track = '#56635A';
  const pct = props.total > 0 ? props.packed / props.total : 0;
  const ready = props.total > 0 && props.packed === props.total;
  const left = props.total - props.packed;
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
  const shell = [fillMaxSize(), cornerRadius(24), background(forest), paddingAll(16)];
  // Same size for both cards so their edges line up with the left column.
  const cardMods = [width(156), height(76), cornerRadius(16), background(frost), padding(14, 10, 14, 10)];

  if (props.empty) {
    return (
      <Box modifiers={shell}>
        <Text color={terracotta} style={{ fontSize: 11, fontWeight: 'bold' }}>
          ✦ PACK IT UP
        </Text>
        <Box contentAlignment="bottomStart" modifiers={[fillMaxSize()]}>
          <Column>
            <Text color={cream} style={{ fontSize: 22, fontWeight: 'bold' }}>
              Where to next?
            </Text>
            <Text color={sand} style={{ fontSize: 13 }}>
              Open the app to plan a trip
            </Text>
          </Column>
        </Box>
      </Box>
    );
  }

  return (
    <Box modifiers={shell}>
      {/* Left: trip and countdown as one block, centered beside the cards. */}
      <Box contentAlignment="centerStart" modifiers={[fillMaxSize()]}>
        <Column modifiers={[padding(0, 0, 168, 0)]}>
          <Text color={ready ? sand : terracotta} style={{ fontSize: 11, fontWeight: 'bold' }}>
            {ready ? '✓  READY TO GO' : '✈  NEXT TRIP'}
          </Text>
          <Spacer modifiers={[height(4)]} />
          <Text color={cream} style={{ fontSize: 24, fontWeight: 'bold' }} maxLines={1}>
            {props.name}
          </Text>
          <Text color={sand} style={{ fontSize: 12 }} maxLines={1}>
            {props.place ? `${props.dates} · ${props.place}` : props.dates}
          </Text>
          <Spacer modifiers={[height(14)]} />
          <Row verticalAlignment="center">
            <Text color={ready ? sand : terracotta} style={{ fontSize: props.days > 1 ? 50 : 30, fontWeight: 'bold' }}>
              {props.days > 1 ? String(props.days) : props.days === 1 ? 'Tmrw' : 'Today'}
            </Text>
            <Spacer modifiers={[width(8)]} />
            <Column>
              <Text color={sand} style={{ fontSize: 10, fontWeight: 'bold' }}>
                {props.days > 1 ? 'DAYS' : 'YOU'}
              </Text>
              <Text color={sand} style={{ fontSize: 10, fontWeight: 'bold' }}>
                {props.days > 1 ? 'TO GO' : 'LEAVE'}
              </Text>
            </Column>
          </Row>
        </Column>
      </Box>

      {/* Right: forecast card over packing card, centered like the left block. */}
      <Box contentAlignment="centerEnd" modifiers={[fillMaxSize()]}>
        <Column>
          <Row verticalAlignment="center" modifiers={cardMods}>
            <Text style={{ fontSize: 24 }}>{weather ? (icons[weather.symbol] ?? '🌤️') : '🌤️'}</Text>
            <Spacer modifiers={[width(10)]} />
            {weather ? (
              <Column>
                <Text color={cream} style={{ fontSize: 16, fontWeight: 'bold' }}>
                  {`${weather.hi}° / ${weather.lo}°`}
                </Text>
                <Text color={sand} style={{ fontSize: 11 }} maxLines={1}>
                  {weather.label}
                </Text>
              </Column>
            ) : (
              <Text color={sand} style={{ fontSize: 11 }} maxLines={2}>
                {props.place ? 'Forecast opens 2 weeks out' : 'Add a destination for weather'}
              </Text>
            )}
          </Row>
          <Spacer modifiers={[height(14)]} />
          <Column verticalAlignment="center" modifiers={cardMods}>
            <Row verticalAlignment="bottom">
              <Text color={cream} style={{ fontSize: 16, fontWeight: 'bold' }}>
                {String(props.packed)}
              </Text>
              <Text color={sand} style={{ fontSize: 11, fontWeight: 'bold' }}>
                {ready ? ` / ${props.total} · all packed` : ` / ${props.total} · ${left} left`}
              </Text>
            </Row>
            <Spacer modifiers={[height(10)]} />
            <LinearProgressIndicator
              progress={pct}
              color={ready ? sand : terracotta}
              trackColor={track}
              modifiers={[fillMaxWidth(), height(6), cornerRadius(3)]}
            />
          </Column>
        </Column>
      </Box>
    </Box>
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
