import { Linking, ScrollView, StyleSheet, View } from 'react-native';

import { Card, ScreenHeader, T } from '@/components/ui';
import { PRIVACY_SECTIONS, PRIVACY_UPDATED, SUPPORT_EMAIL } from '@/lib/privacy';
import { space } from '@/lib/theme';

/** The privacy policy, readable offline inside the app. */
export default function PrivacyScreen() {
  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <ScreenHeader back="back" subtitle={`Updated ${PRIVACY_UPDATED}`} title="Privacy" />
      <View style={styles.body}>
        {PRIVACY_SECTIONS.map((section) => (
          <Card key={section.title} style={{ gap: space.sm }}>
            <T variant="heading">{section.title}</T>
            {section.body.map((p) => (
              <T key={p} variant="body" tone="muted">
                {p}
              </T>
            ))}
          </Card>
        ))}
        {SUPPORT_EMAIL ? (
          <T variant="caption" tone="muted" style={{ textAlign: 'center' }} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}>
            Questions? {SUPPORT_EMAIL}
          </T>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 48 },
  body: { paddingHorizontal: space.xl, gap: space.lg },
});
