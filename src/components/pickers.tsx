import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { createElement, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { T, Tappable } from '@/components/ui';
import { formatDay, formatTime, parseDay, toDayString } from '@/lib/dates';
import { font, radius, space, useColors } from '@/lib/theme';

/**
 * iOS shows the compact native picker inline, Android opens the system dialog
 * from a tinted button, and web falls back to the browser's own input.
 */
function PickerField({
  label,
  display,
  mode,
  value,
  webValue,
  onChange,
  onWebChange,
  minimumDate,
  webMin,
}: {
  label: string;
  display: string;
  mode: 'date' | 'time';
  value: Date;
  webValue: string;
  onChange: (d: Date) => void;
  onWebChange: (v: string) => void;
  minimumDate?: Date;
  webMin?: string;
}) {
  const c = useColors();
  const [open, setOpen] = useState(false);

  const onNativeChange = (e: DateTimePickerEvent, d?: Date) => {
    setOpen(false);
    if (e.type === 'set' && d) onChange(d);
  };

  return (
    <View style={styles.row}>
      <T variant="body">{label}</T>
      {Platform.OS === 'web' ? (
        createElement('input', {
          type: mode,
          value: webValue,
          min: webMin,
          onChange: (e: { target: { value: string } }) => e.target.value && onWebChange(e.target.value),
          style: {
            fontSize: 15,
            padding: '10px 14px',
            borderRadius: radius.sm,
            border: 'none',
            outline: 'none',
            background: c.primarySoft,
            color: c.primaryInk,
            colorScheme: c.scheme,
            fontFamily: font.semibold,
          },
        })
      ) : Platform.OS === 'ios' ? (
        <DateTimePicker
          value={value}
          mode={mode}
          display="compact"
          themeVariant={c.scheme}
          accentColor={c.primary}
          minimumDate={minimumDate}
          onChange={onNativeChange}
        />
      ) : (
        <>
          <Tappable onPress={() => setOpen(true)} style={[styles.pill, { backgroundColor: c.primarySoft }]}>
            <T variant="caption" tone="primary" style={{ fontFamily: font.semibold, fontSize: 15 }}>
              {display}
            </T>
          </Tappable>
          {open && (
            <DateTimePicker value={value} mode={mode} minimumDate={minimumDate} onChange={onNativeChange} />
          )}
        </>
      )}
    </View>
  );
}

export function DateField({
  label,
  value,
  onChange,
  minimum,
}: {
  label: string;
  value: string;
  onChange: (day: string) => void;
  minimum?: string;
}) {
  return (
    <PickerField
      label={label}
      mode="date"
      display={formatDay(value)}
      value={parseDay(value)}
      webValue={value}
      minimumDate={minimum ? parseDay(minimum) : undefined}
      webMin={minimum}
      onChange={(d) => onChange(toDayString(d))}
      onWebChange={onChange}
    />
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

export function TimeField({
  label,
  hour,
  minute,
  onChange,
}: {
  label: string;
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
}) {
  const value = new Date();
  value.setHours(hour, minute, 0, 0);
  return (
    <PickerField
      label={label}
      mode="time"
      display={formatTime(hour, minute)}
      value={value}
      webValue={`${pad(hour)}:${pad(minute)}`}
      onChange={(d) => onChange(d.getHours(), d.getMinutes())}
      onWebChange={(v) => {
        const [h, m] = v.split(':').map(Number);
        onChange(h, m);
      }}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space.sm,
    gap: space.md,
  },
  pill: { borderRadius: radius.sm, paddingHorizontal: space.md, paddingVertical: 10 },
});
