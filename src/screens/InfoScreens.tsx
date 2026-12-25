import React from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import legal from '../data/legal.json';
import appJson from '../../app.json';
import { colors, sheet } from '../theme';

interface Section {
  title: string;
  body: string[];
}

function Sections({ sections }: { sections: Section[] }) {
  return (
    <>
      {sections.map((s) => (
        <Card key={s.title} style={{ gap: 8 }}>
          <Text style={styles.title}>{s.title}</Text>
          {s.body.map((p, i) => (
            <Text key={i} style={styles.body}>
              {p}
            </Text>
          ))}
        </Card>
      ))}
    </>
  );
}

export function AboutScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen title="About us" subtitle={`${legal.appName} version ${appJson.expo.version}`} onBack={onBack}>
      <ScrollView contentContainerStyle={styles.content}>
        <Sections sections={legal.about} />
      </ScrollView>
    </Screen>
  );
}

export function PrivacyScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen title="Privacy policy" subtitle={`Effective ${legal.effectiveDate}`} onBack={onBack}>
      <ScrollView contentContainerStyle={styles.content}>
        <Sections sections={legal.privacy} />
      </ScrollView>
    </Screen>
  );
}

async function open(url: string, failMessage: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Could not open', failMessage);
  }
}

export function ContactScreen({ onBack }: { onBack: () => void }) {
  const subject = encodeURIComponent(`${legal.appName} feedback`);
  return (
    <Screen title="Contact us" subtitle="We would love to hear from you" onBack={onBack}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={{ gap: 6 }}>
          <Text style={styles.title}>{legal.publisher}</Text>
          <Text style={styles.body}>
            Questions, corrections or ideas? Send us a message and we will reply as soon as we can.
          </Text>
        </Card>
        <View style={{ gap: 10 }}>
          <Button
            label={`Email: ${legal.email}`}
            onPress={() =>
              open(`mailto:${legal.email}?subject=${subject}`, `Please write to us at ${legal.email}`)
            }
          />
          <Button
            label={`WhatsApp: ${legal.whatsappDisplay}`}
            variant="outline"
            onPress={() =>
              open(`https://wa.me/${legal.whatsappIntl}`, `Please message us on WhatsApp: ${legal.whatsappDisplay}`)
            }
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = sheet({
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 16, fontWeight: '800', color: colors.onSelected === '#FFFFFF' ? colors.text : colors.primaryDark },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
});
