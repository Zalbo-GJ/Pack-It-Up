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
}: {
  label: string;
  display: string;
  mode: 'date' | 'time';
  value: Date;
  webValue: string;
  onChange: (d: Date) => void;
  onWebChange: (v: string) => void;
  minimumDate?: Date;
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
